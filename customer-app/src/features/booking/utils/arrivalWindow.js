export const ARRIVAL_WINDOW_MINUTES = 120;

export function formatArrivalTime(minutes) {
  const dayMinutes = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(dayMinutes / 60)).padStart(2, '0')}:${String(dayMinutes % 60).padStart(2, '0')}`;
}

export function formatArrivalWindow(startMinutes) {
  const end = startMinutes + ARRIVAL_WINDOW_MINUTES;
  return `${formatArrivalTime(startMinutes)} - ${formatArrivalTime(end)}${end >= 1440 ? ' (ngày hôm sau)' : ''}`;
}

export function scheduledArrivalDate(day, startMinutes, now = Date.now()) {
  const date = new Date(day.year, day.month - 1, day.dayOfMonth, Math.floor(startMinutes / 60), startMinutes % 60);
  if (date.getTime() <= now) throw new Error('Vui lòng chọn thời gian trong tương lai.');
  return date;
}
