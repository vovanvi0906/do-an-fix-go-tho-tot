import { Injectable, Dependencies, ConflictException } from '@nestjs/common';
import { OrderWorkflowService } from './order-workflow.service';
import { OrderBeforeMediaService } from './order-before-media.service';

// Reuse validated image/storage handling; AFTER authorization requires the assigned
// worker and an active job, without reusing the consumed start FaceID proof.
@Injectable()
@Dependencies(OrderWorkflowService)
export class OrderAfterMediaService extends OrderBeforeMediaService {
  constructor(workflow) { super(null); this.workflow = workflow; }

  async authorize(userId, orderId, action) {
    const { order } = await this.workflow.access(orderId, userId, ['WORKER']);
    if (order.status !== 'IN_PROGRESS' || !order.startedAt)
      throw new ConflictException('AFTER_PHOTO_STAGE_REQUIRED');
    const context = { workerId: order.workerId, orderId, startedAt: new Date(order.startedAt).getTime() };
    return action ? action(null, context) : context;
  }

  prefix({ workerId, orderId, startedAt }) {
    return `fixgo/order-after/${workerId}/${orderId}/${startedAt}/`;
  }
}
