import { randomUUID } from 'crypto';
import { OrderTravelService } from './order-travel.service';
// sizefile-exception: Legacy WebSocket gateway exceeds line limit; edits scoped strictly to emitCatalogUpdated.
import { persistWorkerOfferNotifications } from '../worker-notifications/worker-offer-notifications';
import { JwtService } from '@nestjs/jwt';
import { WsException } from '@nestjs/websockets';
import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Injectable, Logger, Dependencies, Bind } from '@nestjs/common';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';

/**
 * OrderGateway (Namespace: /orders)
 * Quản lý kết nối Socket.IO thời gian thực cho luồng đặt đơn:
 *
 * Server -> Client:
 * - order:status_changed   { orderId, status, timestamp }
 * - worker:location_update { orderId, lat, lng }
 * - order:matched          { orderId, worker: {...} }
 *
 * Client -> Server:
 * - worker:update_location { orderId, lat, lng }  (throttle tối đa 1 lần / 3 giây)
 * - order:join             { orderId }            (join room khi mở màn hình theo dõi đơn)
 * - order:leave            { orderId }            (rời room khi đóng màn hình, tránh leak listener)
 */
@WebSocketGateway({
  namespace: '/orders',
  cors: {
    origin: '*',
  },
})
@Injectable()
@Dependencies(RedisService, PrismaService, OrderTravelService)
export class OrderGateway {
  @WebSocketServer()
  server;

  constructor(redisService, prisma, travel) {
    this.travel = travel;
    this.instanceId = randomUUID();
    this.redisService = redisService;
    this.prisma = prisma;
    this.logger = new Logger(OrderGateway.name);

    // Map lưu vết thời điểm gửi GPS gần nhất của thợ (để throttle 3s)
    // Key: `${clientId}:${orderId}` -> Value: timestamp (ms)
    this.throttleMap = new Map();
    this.workerSockets = new Map();
  }

  afterInit(server) {
    server.use(async (client, next) => {
      try { await this.authenticate(client); next(); }
      catch { next(new Error('UNAUTHORIZED')); }
    });
    this.logger.log(
      '📡 [WebSocket Gateway] OrderGateway initialized on namespace /orders',
    );

    // Thiết lập Redis Subscriber nếu có cụm phân tán
    try {
      const redisClient = this.redisService?.getClient();
      if (redisClient) {
        const subClient = redisClient.duplicate();
        subClient.subscribe(
          'order:broadcast:new',
          'order:broadcast:status',
          'order:broadcast:location',
          'worker:notifications:changed',
        );
        subClient.on('message', (channel, message) => {
          try {
            const payload = JSON.parse(message);
            if (channel === 'worker:notifications:changed') {
              if (typeof payload.workerId === 'string') this.server?.to(`worker:${payload.workerId}`).emit('worker-notifications:changed', { workerId: payload.workerId, profileChanged: payload.profileChanged === true,
                  });
            } else if (channel === 'order:broadcast:new') {
              this.handleRedisNewOrder(payload);
            } else if (channel === 'order:broadcast:status') {
              this.emitStatusChanged(payload.orderId, payload.status);
            } else if (channel === 'order:broadcast:location') {
              if (payload.source !== this.instanceId)
                this.emitWorkerLocationUpdate(
                payload.orderId,
                payload.lat,
                payload.lng,
                  payload.point || {},
                  true,
              );
            }
          } catch (e) {
            this.logger.error('Lỗi parse message từ Redis PubSub:', e);
          }
        });
        this.logger.log(
          '⚡ [Redis PubSub] Subscribed to order channels on namespace /orders',
        );
      }
    } catch (err) {
      this.logger.warn('⚠️ [Redis PubSub Warning]:', err.message);
    }
  }

  async authenticate(client) {
    const token = String(client.handshake?.auth?.token || '').replace(/^Bearer /i, '',
    );
    const payload = new JwtService({ secret: process.env.JWT_SECRET || 'super-secret',
    }).verify(token);
    if (payload.type === 'refresh' || !payload.sub) throw new WsException('ACCESS_TOKEN_REQUIRED');
    const actor = await this.prisma.user.findUnique({ where: { id: payload.sub }, include: { workerProfile: true },
    });
    if (!actor || actor.status !== 'ACTIVE' || !['CUSTOMER', 'WORKER', 'ADMIN'].includes(actor.role)) throw new WsException('ACTIVE_ACCOUNT_REQUIRED');
    client.data = { ...client.data, actor, tokenExpiresAt: payload.exp * 1000 };
    return actor;
  }

  async orderAccess(client, orderId) {
    const actor = await this.authenticate(client);
    const order = await this.prisma.order.findUnique({ where: { id: orderId },
    });
    if (!order || !(actor.role === 'ADMIN' ||
      (actor.role === 'CUSTOMER' && order.customerId === actor.id) ||
      (actor.role === 'WORKER' && actor.workerProfile && order.workerId === actor.workerProfile.id))) {
      throw new WsException('ORDER_ACCESS_DENIED');
    }
    return { actor, order };
  }

  @SubscribeMessage('join_room')
  @Bind(ConnectedSocket())
  async handleIdentityRoom(client) {
    const actor = await this.authenticate(client);
    // Ignore role/profile/user IDs in the incoming payload.
    client.join(`user:${actor.id}`);
    if (actor.role === 'WORKER' && actor.workerProfile) {
      client.join(`worker:${actor.workerProfile.id}`);
      client.join('workers');
    }
    return { status: 'joined' };
  }

  handleConnection(client) {
    this.logger.log(`🟢 [Socket Connected] Client ID: ${client.id} on /orders`);
    if (!client.data?.actor) { client.disconnect(true); return; }
    client.join(`user:${client.data.actor.id}`);
    if (client.data.actor.role === 'WORKER' && client.data.actor.workerProfile) {
      const workerId = client.data.actor.workerProfile.id;
      client.join(`worker:${workerId}`);
      client.join('workers');
      this.trackWorkerConnect(workerId, client.id);
    }
    client.authExpiryTimer = setTimeout(() => client.disconnect(true), Math.max(0, client.data.tokenExpiresAt - Date.now()),
    );
    client.orderRooms = new Set();
  }

  handleDisconnect(client) {
    clearTimeout(client.authExpiryTimer);
    this.logger.log(`🔴 [Socket Disconnected] Client ID: ${client.id}`);
    if (client.data?.actor?.role === 'WORKER' && client.data?.actor?.workerProfile?.id) {
      this.trackWorkerDisconnect(client.data.actor.workerProfile.id, client.id);
    }

    // Dọn dẹp bộ nhớ throttle liên quan đến client này để tránh Memory Leak
    for (const key of this.throttleMap.keys()) {
      if (key.startsWith(`${client.id}:`)) {
        this.throttleMap.delete(key);
      }
    }

    if (client.orderRooms) {
      client.orderRooms.clear();
    }
  }

  // Availability is a worker choice, independent from a transient socket connection.
  trackWorkerConnect(workerId, socketId) {
    if (!workerId) return;
    if (!this.workerSockets.has(workerId)) this.workerSockets.set(workerId, new Set());
    this.workerSockets.get(workerId).add(socketId);
  }

  trackWorkerDisconnect(workerId, socketId) {
    if (!workerId) return;
    const sockets = this.workerSockets.get(workerId);
    if (!sockets) return;
    sockets.delete(socketId);
    if (!sockets.size) this.workerSockets.delete(workerId);
  }

  // ==========================================
  // CLIENT -> SERVER: ROOM SUBSCRIPTIONS
  // ==========================================

  /**
   * Client join room theo orderId khi mở màn hình theo dõi đơn
   */
  @SubscribeMessage('order:join')
  @Bind(ConnectedSocket(), MessageBody())
  async handleJoinOrder(client, data) {
    const orderId = typeof data === 'string' ? data : data?.orderId;
    if (!orderId) {
      return { status: 'error', message: 'Thiếu orderId để join room' };
    }

    await this.orderAccess(client, orderId);
    const roomName = `order:${orderId}`;
    client.join(roomName);

    if (client.orderRooms) {
      client.orderRooms.add(orderId);
    }

    this.logger.log(`👁️ Client ${client.id} joined room: ${roomName}`);
    return { status: 'joined', orderId, room: roomName };
  }

  /**
   * Client rời room khi rời màn hình để tránh leak listener
   */
  @SubscribeMessage('order:leave')
  @Bind(ConnectedSocket(), MessageBody())
  handleLeaveOrder(client, data) {
    const orderId = typeof data === 'string' ? data : data?.orderId;
    if (!orderId) {
      return { status: 'error', message: 'Thiếu orderId để leave room' };
    }

    const roomName = `order:${orderId}`;
    client.leave(roomName);

    if (client.orderRooms) {
      client.orderRooms.delete(orderId);
    }

    this.logger.log(`👋 Client ${client.id} left room: ${roomName}`);
    return { status: 'left', orderId, room: roomName };
  }

  @SubscribeMessage('join_order')
  @Bind(ConnectedSocket(), MessageBody())
  handleLegacyJoinOrder(client, data) { return this.handleJoinOrder(client, data); }

  @SubscribeMessage('leave_order')
  @Bind(ConnectedSocket(), MessageBody())
  handleLegacyLeaveOrder(client, data) { return this.handleLeaveOrder(client, data); }

  /**
   * Admin portal subscribe kênh theo dõi đơn hàng toàn hệ thống
   */
  @SubscribeMessage('admin:orders:join')
  @Bind(ConnectedSocket())
  async handleAdminJoinOrders(client) {
    const actor = await this.authenticate(client);
    if (actor.role !== 'ADMIN') throw new WsException('ADMIN_REQUIRED');
    client.join('admin_orders_room');
    this.logger.log(`🛡️ Admin Client ${client.id} joined admin_orders_room`);
    return { status: 'joined', room: 'admin_orders_room' };
  }

  @SubscribeMessage('admin:join')
  @Bind(ConnectedSocket())
  async handleLegacyAdminJoin(client) { return this.handleAdminJoinOrders(client); }

  // ==========================================
  // CLIENT -> SERVER: WORKER GPS LOCATION
  // ==========================================

  /**
   * Thợ cập nhật vị trí GPS thời gian thực (Throttle tối đa 1 lần / 3 giây)
   */
  @SubscribeMessage('worker:update_location')
  @Bind(ConnectedSocket(), MessageBody())
  async handleWorkerUpdateLocation(client, data) {
    const { actor } = await this.orderAccess(client, data?.orderId);
    const result = await this.travel.record(actor.id, data.orderId, data);
    if (result.accepted)
      this.emitWorkerLocationUpdate(
        data.orderId,
        result.point.lat,
        result.point.lng,
        result.point,
      );

    return {
      status: result.accepted ? 'ok' : 'ignored', ...result };
  }

  /**
   * Thợ đang bật trực tuyến gửi GPS định kỳ khi chưa có đơn để bản đồ khách cập nhật realtime
   */
  @SubscribeMessage('worker:presence_location')
  @Bind(ConnectedSocket(), MessageBody())
  async handleWorkerPresenceLocation(client, data) {
    const actor = await this.authenticate(client);
    if (actor.role !== 'WORKER' || !actor.workerProfile?.id) {
      throw new WsException('FORBIDDEN');
    }
    const { lat, lng } = data || {};
    const parsedLat = parseFloat(lat);
    const parsedLng = parseFloat(lng);
    if (!Number.isFinite(parsedLat) || Math.abs(parsedLat) > 90 || !Number.isFinite(parsedLng) || Math.abs(parsedLng) > 180) {
      return { status: 'error', message: 'Tọa độ GPS không hợp lệ' };
    }

    const workerId = actor.workerProfile.id;
    const throttleKey = `presence:${workerId}`;
    const now = Date.now();
    const last = this.throttleMap.get(throttleKey) || 0;
    if (now - last < 5000) {
      return { status: 'throttled', retryAfterMs: 5000 - (now - last) };
    }
    this.throttleMap.set(throttleKey, now);

    const profile = await this.prisma.workerProfile.findUnique({
      where: { id: workerId },
      select: { isOnline: true },
    });
    if (!profile?.isOnline) {
      return { status: 'ignored', message: 'Thợ đang ngoại tuyến' };
    }

    await this.prisma.workerProfile.update({
      where: { id: workerId },
      data: { currentLat: parsedLat, currentLng: parsedLng },
    });
    this.emitNearbyWorkersChanged({ workerId, isOnline: true, lat: parsedLat, lng: parsedLng,
    });
    return { status: 'ok', workerId, lat: parsedLat, lng: parsedLng, timestamp: new Date().toISOString(),
    };
  }

  // ==========================================
  // SERVER -> CLIENT: BROADCAST EMITTERS
  // ==========================================

  /**
   * 1. Server -> Client: order:status_changed { orderId, status, timestamp }
   */
  emitStatusChanged(orderId, status, updatedAt) {
    if (!orderId || !status) return;

    const payload = {
      orderId,
      status,
      ...(updatedAt ? { updatedAt } : {}),
      capturedAt: point.capturedAt
        ? new Date(point.capturedAt).toISOString()
        : null,
      accuracy: point.accuracy ?? null,
      timestamp: point.receivedAt
        ? new Date(point.receivedAt).toISOString()
        : new Date().toISOString(),
    };

    const roomName = `order:${orderId}`;
    this.logger.log(
      `📢 [Emit order:status_changed] Đơn ${orderId} -> ${status}`,
    );

    if (this.server) {
      this.server.to(roomName).emit('order:status_changed', payload);
      // Compatibility alias
      this.server.to(roomName).emit('order.status', payload);

      // Broadcast to Admin order portal
      this.server.to('admin_orders_room').emit('order:status_changed', payload);
      this.server.to('admin_orders_room').emit('order.status', payload);


      // Nếu đơn hàng đã kết thúc (COMPLETED, PAID, CANCELLED), tự động giải phóng room để tránh leak listener
      if (['COMPLETED', 'PAID', 'CANCELLED'].includes(status)) {
        try {
          if (typeof this.server.in === 'function') {
            this.server.in(roomName).socketsLeave(roomName);
            this.logger.log(
              `🧹 [Room Cleanup] Đã giải phóng room ${roomName} sau khi hoàn tất trạng thái ${status}`,
            );
          }
        } catch (e) {
          // Socket.IO cleanup fallback
        }
      }
    }
  }

  /**
   * 2. Server -> Client: worker:location_update { orderId, lat, lng }
   */
  emitWorkerLocationUpdate(orderId, lat, lng, point = {}, remote = false) {
    if (!orderId) return;

    const payload = {
      orderId,
      lat: parseFloat(lat),
      lng: parseFloat(lng),
      capturedAt: point.capturedAt
        ? new Date(point.capturedAt).toISOString()
        : null,
      accuracy: point.accuracy ?? null,
      timestamp: point.receivedAt
        ? new Date(point.receivedAt).toISOString()
        : new Date().toISOString(),
    };

    const roomName = `order:${orderId}`;
    if (this.server) {
      this.server.to(roomName).emit('worker:location_update', payload);
    }
    if (!remote) {
      const redis = this.redisService?.getClient?.();
      if (redis)
        void redis
          .publish(
            'order:broadcast:location',
            JSON.stringify({
              orderId,
              lat,
              lng,
              point,
              source: this.instanceId,
            }),
          )
          .catch(() => {});
    }
  }

  /**
   * Server -> Client: workers:nearby_changed { workerId, userId, isOnline, lat, lng, timestamp }
   */
  emitNearbyWorkersChanged(payload = {}) {
    if (!this.server) return;
    this.server.emit('workers:nearby_changed', {
      ...payload,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Server -> Client (/orders): catalog:updated / service.updated / category.updated
   */
  emitCatalogUpdated(action, payload = {}) {
    if (!this.server) return;
    const body = { action, ...payload, timestamp: new Date().toISOString() };
    this.server.emit('catalog:updated', body);
    if (payload.service) this.server.emit('service.updated', body);
    if (payload.category || payload.target) this.server.emit('category.updated', body);
  }

  /**
   * Server -> Workers (/orders): wallet:policy_updated, wallet:updated, wallet:accounts_updated
   */
  emitWalletPolicyUpdated(payload = {}) {
    if (!this.server) return;
    const body = { ...payload, timestamp: new Date().toISOString() };
    this.server.to('workers').emit('wallet:policy_updated', body);
    this.server.to('workers').emit('wallet:updated', { reason: 'policy_updated', ...body });
  }

  emitWalletUpdated(workerId, payload = {}) {
    if (!this.server || !workerId) return;
    const body = { workerId, ...payload, timestamp: new Date().toISOString() };
    this.server.to(`worker:${workerId}`).emit('wallet:updated', body);
    if (payload.userId) {
      this.server.to(`user:${payload.userId}`).emit('wallet:updated', body);
    }
  }

  emitWalletAccountsUpdated(payload = {}) {
    if (!this.server) return;
    const body = { ...payload, timestamp: new Date().toISOString() };
    this.server.to('workers').emit('wallet:accounts_updated', body);
    this.server.to('workers').emit('wallet:updated', { reason: 'platform_bank_changed', ...body });
  }

  /**
   * 3. Server -> Client: order:matched { orderId, worker: {...} }
   */
  emitOrderMatched(orderId, worker) {
    if (!orderId) return;

    const payload = {
      orderId,
      worker: {
        id: worker?.id,
        fullName: worker?.fullName || 'Kỹ thuật viên đối tác',
        phone: worker?.phone || worker?.user?.phone,
        avatarUrl: worker?.avatarUrl,
        rating: worker?.ratingAvg || worker?.rating || 5.0,
      },
      capturedAt: point.capturedAt
        ? new Date(point.capturedAt).toISOString()
        : null,
      accuracy: point.accuracy ?? null,
      timestamp: point.receivedAt
        ? new Date(point.receivedAt).toISOString()
        : new Date().toISOString(),
    };

    const roomName = `order:${orderId}`;
    this.logger.log(
      `🎉 [Emit order:matched] Đơn ${orderId} khớp với thợ: ${payload.worker.fullName}`,
    );

    if (this.server) {
      this.server.to(roomName).emit('order:matched', payload);
      this.server.to(roomName).emit('order.accepted', payload);
      // Compatibility alias
      this.server.to(roomName).emit('order.matched', payload);

      // Broadcast to Admin order portal
      this.server.to('admin_orders_room').emit('order:matched', payload);
      this.server.to('admin_orders_room').emit('order.matched', payload);

    }
  }

  /**
   * 4. Server -> Client: order:price_adjusted { orderId, status, additionalPrice, newTotal, reason }
   */
  emitPriceAdjusted(orderId, payload) {
    if (!orderId) return;
    const roomName = `order:${orderId}`;
    this.logger.log(
      `💰 [Emit order:price_adjusted] Đơn ${orderId} điều chỉnh giá:`,
      payload,
    );
    if (this.server) {
      this.server.to(roomName).emit('order:price_adjusted', {
        orderId,
        ...payload,
        timestamp: new Date().toISOString(),
      });
    }
  }

  /**
   * 5. Server -> Client: order:no_worker_found { orderId, canScheduleLater, canCancelFree }
   */
  emitNoWorkerFound(orderId) {
    if (!orderId) return;
    const roomName = `order:${orderId}`;
    this.logger.log(
      `⚠️ [Emit order:no_worker_found] Đơn ${orderId} không tìm thấy thợ sau bán kính mở rộng`,
    );
    if (this.server) {
      this.server.to(roomName).emit('order:no_worker_found', {
        orderId,
        message:
          'Hệ thống chưa tìm thấy thợ khả dụng gần bạn trong khu vực này.',
        canScheduleLater: true,
        canCancelFree: true,
        timestamp: new Date().toISOString(),
      });
    }
  }

  broadcastNewOrderToWorkers(workers, orderData, { notifyAdmins = true } = {}) {
    if (!workers || workers.length === 0) return;
    if (orderData?.id && this.prisma?.workerNotification) {
      void persistWorkerOfferNotifications(this.prisma, workers, orderData,
      ).catch(() => this.logger.warn('Could not store new-order inbox offers'));
    }
    this.logger.log(
      `📡 [Emit order.new] Bắn tín hiệu đơn ${orderData?.id} tới ${workers.length} thợ`,
    );

    if (this.server) {
      const payload = {
        orderId: orderData?.id,
        id: orderData?.id,
        service: orderData?.service,
        totalPrice: orderData?.totalPrice,
        addressText: orderData?.addressText,
        status: orderData?.status || 'SEARCHING',
        createdAt: orderData?.createdAt || new Date().toISOString(),

      };

      workers.forEach((worker) => {
        const workerId = worker.workerId || worker.id;
        if (workerId) this.server.to(`worker:${workerId}`).emit('order.new', payload);
      });
      if (!notifyAdmins) return; // radius expansion re-dispatch, not a new order
      this.server.to('admin_orders_room').emit('order.created', payload);
      this.server.to('admin_orders_room').emit('order:created', payload);
      this.server.to('admin_orders_room').emit('order.new', payload);
    }
  }

  emitOrderStatusUpdated(order, newStatus) {
    this.emitStatusChanged(order?.id, newStatus);
  }

  emitOrderAccepted(order, workerProfile) {
    this.emitOrderMatched(order?.id, workerProfile);
  }

  handleRedisNewOrder(payload) {
    this.broadcastNewOrderToWorkers(payload.workers, payload.order);
  }
}

// Export alias để tương thích toàn bộ import cũ
export const OrdersGateway = OrderGateway;
