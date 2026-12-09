let offsetMs = 0;

// Only authenticated face-status responses set this clock. Authorization and
// proof consumption are always checked again by the backend.
export function syncServerClock(serverTime, receivedAt = Date.now()) {
  const timestamp = Date.parse(serverTime);
  if (Number.isFinite(timestamp)) offsetMs = timestamp - receivedAt;
}

export function serverNow(deviceNow = Date.now()) {
  return deviceNow + offsetMs;
}
