import * as Crypto from 'expo-crypto';

// One id per logical submission: retries reuse it so the backend can deduplicate.
export function newClientRequestId() {
  try {
    return Crypto.randomUUID();
  } catch {
    return `req-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  }
}
