const dateOptions = {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
};
const calendarDate = (value) =>
  new Date(value).toLocaleDateString("vi-VN", dateOptions);

export function groupNotificationsByDay(items, now = new Date()) {
  const today = calendarDate(now);
  const yesterday = calendarDate(new Date(new Date(now).getTime() - 86400000));
  const groups = new Map();
  const sorted = [...items].sort(
    (a, b) =>
      new Date(b.createdAt) - new Date(a.createdAt) || b.id.localeCompare(a.id),
  );
  for (const item of sorted) {
    const date = calendarDate(item.createdAt);
    const label =
      date === today
        ? `Hôm nay · ${date}`
        : date === yesterday
          ? `Hôm qua · ${date}`
          : date;
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(item);
  }
  return [...groups];
}

export const notificationTime = (value) =>
  new Date(value).toLocaleTimeString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
