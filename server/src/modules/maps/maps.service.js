import {
  Injectable,
  Dependencies,
  BadRequestException,
  ServiceUnavailableException,
  HttpException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const houseNumber = (text) =>
  String(text || '')
    .trim()
    .match(/^(\d+(?:\/\d+)*(?:[a-z])?)(?=\s|,|$)/i)?.[1]
    ?.toUpperCase() || null;
const labelOf = (row) =>
  String(row?.display || [row?.name, row?.address].filter(Boolean).join(', ')).trim();
const coordinate = (row) =>
  row &&
  Number.isFinite(row.lat) &&
  Math.abs(row.lat) <= 90 &&
  Number.isFinite(row.lng) &&
  Math.abs(row.lng) <= 180;

@Injectable()
@Dependencies(ConfigService)
export class MapsService {
  constructor(config) {
    this.config = config;
    this.cache = new Map();
    this.requests = new Map();
  }
  rateLimit(userId, operation) {
    userId = `${userId}:${operation}`;
    const now = Date.now();
    const previous = this.requests.get(userId) || [];
    const recent = previous.filter((time) => now - time < 60000);
    if (recent.length >= 40 || (recent.length && now - recent.at(-1) < 500))
      throw new HttpException(
        {
          code: 'GEOCODING_RATE_LIMIT',
          message: 'Bạn đang tra địa chỉ quá nhanh. Vui lòng đợi một chút rồi thử lại.',
        },
        429,
      );
    if (this.requests.size >= 2000 && !this.requests.has(userId))
      this.requests.delete(this.requests.keys().next().value);
    this.requests.set(userId, [...recent, now]);
  }
  async request(path, params) {
    const key = this.config.get('VIETMAP_API_KEY');
    if (!key)
      throw new ServiceUnavailableException({
        code: 'GEOCODING_NOT_CONFIGURED',
        message: 'Dịch vụ địa chỉ Việt Nam chưa được cấu hình.',
      });
    const cacheKey = path + JSON.stringify(params),
      previous = this.cache.get(cacheKey);
    if (previous && previous.expires > Date.now()) return previous.data;
    const controller = new AbortController(),
      timer = setTimeout(() => controller.abort(), 7000);
    try {
      const query = new URLSearchParams({ apikey: key, ...params });
      const response = await fetch(`https://maps.vietmap.vn/api/${path}?${query}`, {
        signal: controller.signal,
        redirect: 'error',
      });
      if (!response.ok) throw new Error('PROVIDER_ERROR');
      const data = await response.json();
      if (path === 'place/v4' ? !coordinate(data) : !Array.isArray(data))
        throw new Error('INVALID_PROVIDER_RESPONSE');
      if (this.cache.size >= 500) this.cache.delete(this.cache.keys().next().value);
      this.cache.set(cacheKey, { data, expires: Date.now() + 60000 });
      return data;
    } catch {
      // Do not return upstream URLs/errors: the services key is in the provider query string.
      throw new ServiceUnavailableException({
        code: 'GEOCODING_UNAVAILABLE',
        message: 'Chưa tra được địa chỉ Việt Nam. Hãy thử lại sau hoặc chọn ghim thủ công.',
      });
    } finally {
      clearTimeout(timer);
    }
  }
  async search(body) {
    if ((body.lat == null) !== (body.lng == null))
      throw new BadRequestException('Cần gửi đủ cả vĩ độ và kinh độ để ưu tiên kết quả.');
    const text = body.text.trim();
    if (text.length < 3) throw new BadRequestException('Nhập ít nhất 3 ký tự để tìm địa chỉ.');
    const params = { text, display_type: '5' };
    if (body.lat != null) params.focus = `${body.lat},${body.lng}`;
    const rows = await this.request('autocomplete/v4', params);
    const expected = houseNumber(text);
    const results = rows
      .filter((row) => typeof row?.ref_id === 'string' && labelOf(row))
      .slice(0, 5)
      .map((row) => ({
        distanceMeters: Number.isFinite(row.distance) ? Math.round(row.distance * 1000) : null,
        referenceId: row.ref_id,
        label: labelOf(row),
        legacyLabel: row.data_old ? labelOf(row.data_old) : null,
        houseNumberMatched: expected ? houseNumber(row.name) === expected : null,
      }));
    return { provider: 'vietmap', attribution: '© VIETMAP', results };
  }
  async place(body) {
    const row = await this.request('place/v4', { refid: body.referenceId });
    return {
      provider: 'vietmap',
      attribution: '© VIETMAP',
      lat: row.lat,
      lng: row.lng,
      label: labelOf(row),
      houseNumber: row.hs_num || null,
    };
  }
  async reverse(body) {
    const rows = await this.request('reverse/v4', {
      lat: String(body.lat),
      lng: String(body.lng),
      display_type: '5',
    });
    return {
      provider: 'vietmap',
      attribution: '© VIETMAP',
      results: rows
        .filter((row) => coordinate(row) && labelOf(row))
        .slice(0, 3)
        .map((row) => ({
          label: labelOf(row),
          legacyLabel: row.data_old ? labelOf(row.data_old) : null,
          lat: row.lat,
          lng: row.lng,
          distanceMeters: Number.isFinite(row.distance) ? Math.round(row.distance * 1000) : null,
        })),
    };
  }
}
