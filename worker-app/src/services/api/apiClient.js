import { sessionEpoch } from '../../features/auth/services/sessionEpoch';
import axios from 'axios';
import { Platform } from 'react-native';
import { tokenStorage } from '../storage/tokenStorage';
import { API_BASE_URL } from './apiConfig';
import { handleTokenRefresh } from './tokenRefreshHandler';
import { sendErrorToLog } from '../../utils/remoteLogger';
import { syncServerClock } from '../../utils/serverClock';

export { API_BASE_URL };
console.log(`🌐 [API Client] Đã khởi tạo kết nối Base URL: ${API_BASE_URL} (Platform: ${Platform.OS})`);

let onUnauthorizedCallback = null;
export const setOnUnauthorizedCallback = (callback) => {
  onUnauthorizedCallback = callback;
};

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'ngrok-skip-browser-warning': 'true',
  },
});

apiClient.interceptors.request.use(
  async (config) => {
    config.sessionEpoch ??= sessionEpoch.current();
    sessionEpoch.assert(config.sessionEpoch);
    config.metadata = { startedAt: Date.now(), requestId: `mobile-${Date.now()}-${Math.random().toString(36).slice(2, 10)}` };
    config.headers['X-Request-ID'] = config.metadata.requestId;
    try {
      config.headers['ngrok-skip-browser-warning'] = 'true';
      const token = await tokenStorage.getToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      } else {
        delete config.headers.Authorization;
      }
      console.log(`📡 [API Request] ${config.method?.toUpperCase()} ${config.baseURL || ''}${config.url}`, {
        hasToken: !!token,
        requestId: config.metadata.requestId,
      });
    } catch (err) {
      console.warn('⚠️ [API Request Interceptor Warning]:', err);
    }
    return config;
  },
  (error) => {
    if (axios.isCancel(error) || error.code === 'ERR_CANCELED') return Promise.reject(error);
    console.error('❌ [API Request Error]:', error);
    return Promise.reject(error);
  }
);

apiClient.interceptors.response.use(
  (response) => {
    console.log(`✅ [API Response] ${response.status} ${response.config.url}`, {
      requestId: response.config.metadata?.requestId,
      durationMs: Date.now() - (response.config.metadata?.startedAt || Date.now()),
    });
    sessionEpoch.assert(response.config.sessionEpoch);
    if (response.config.url === '/workers/me/face/status') {
      const status = response.data?.data || response.data;
      syncServerClock(status?.serverTime);
    }
    return response.data;
  },
  async (error) => {
    // Cancellation is expected on reload/blur. Preserve its identity for callers
    // without reporting it as a network failure or retrying the request.
    if (axios.isCancel(error) || error.code === 'ERR_CANCELED') return Promise.reject(error);
    const originalRequest = error.config;
    if (originalRequest?.sessionEpoch !== undefined) sessionEpoch.assert(originalRequest.sessionEpoch);
    const status = error.response?.status;
    const errorResponse = error.response?.data;

    // Silent refresh token khi gặp 401 (loại trừ endpoint auth login và request đã retry)
    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.startsWith('/auth/') &&
      !originalRequest.url?.includes('/auth/refresh')
    ) {
      return handleTokenRefresh(apiClient, originalRequest, onUnauthorizedCallback);
    }

    if (
      !status &&
      error.code === 'ERR_NETWORK' &&
      originalRequest &&
      !originalRequest._networkRetry
    ) {
      originalRequest._networkRetry = true;
      return apiClient(originalRequest);
    }

    let message = 'Đã có lỗi xảy ra. Vui lòng thử lại sau!';
    if (status === 401) {
      message = 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!';
      if (!originalRequest?.url?.startsWith('/auth/')) {
        const epoch = sessionEpoch.begin();
        await sessionEpoch.write(epoch, () => tokenStorage.clearAll());
        sessionEpoch.assert(epoch);
        if (onUnauthorizedCallback) onUnauthorizedCallback();
      }
    } else if (errorResponse) {
      if (Array.isArray(errorResponse.message)) {
        message = errorResponse.message.join(', ');
      } else if (typeof errorResponse.message === 'string') {
        message = errorResponse.message;
      } else if (errorResponse.error) {
        message = errorResponse.error;
      }
    } else if (error.message === 'Network Error') {
      message = `Không thể kết nối đến máy chủ. Vui lòng kiểm tra backend (${API_BASE_URL})!`;
    } else if (error.code === 'ECONNABORTED') {
      message = 'Kết nối quá thời gian chờ (Timeout). Vui lòng thử lại!';
    }

    console.error(`❌ [API Error] Status: ${status || 'Network Error'} | Message: ${message}`, {
      url: error.config?.url,
      requestId: error.config?.metadata?.requestId,
      code: error.code,
      hasNativeDetail: Boolean(error.request?._response),
    });

    const failure = new Error(message);
    failure.name = 'ApiError';
    failure.status = status;
    failure.code = error.code;
    failure.url = error.config?.url;
    failure.requestId = error.response?.headers?.['x-request-id'] || error.config?.metadata?.requestId;
    failure.cause = error;
    failure.response = error.response;
    void sendErrorToLog(new Error(`${error.config?.method?.toUpperCase()} ${failure.url}: ${status || error.code || 'NETWORK'} ${message}`), 'API_ERROR', 'error', { requestId: failure.requestId });
    return Promise.reject(failure);
  }
);
