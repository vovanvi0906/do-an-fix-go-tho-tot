import {
  groupNotificationsByDay,
  notificationTime,
} from "../src/features/notifications/notificationDates";

it("groups each calendar date separately and sorts days and notifications newest first", () => {
  const rows = [
    { id: "old", createdAt: "2026-12-12T10:00:00Z" },
    { id: "today-early", createdAt: "2026-12-15T17:01:00Z" },
    { id: "yesterday", createdAt: "2026-12-15T16:59:00Z" },
    { id: "older", createdAt: "2026-12-11T10:00:00Z" },
    { id: "today-late", createdAt: "2026-12-16T09:00:00Z" },
  ];
  const groups = groupNotificationsByDay(
    rows,
    new Date("2026-12-16T12:00:00Z"),
  );
  expect(groups.map(([label]) => label)).toEqual([
    "Hôm nay · 16/12/2026",
    "Hôm qua · 15/12/2026",
    "12/12/2026",
    "11/12/2026",
  ]);
  expect(groups[0][1].map((item) => item.id)).toEqual([
    "today-late",
    "today-early",
  ]);
  expect(rows[0].id).toBe("old");
});

it("handles yesterday across year boundaries and shows hours in Vietnam time", () => {
  expect(
    groupNotificationsByDay(
      [{ id: "n1", createdAt: "2025-12-31T16:59:00Z" }],
      new Date("2025-12-31T17:01:00Z"),
    )[0][0],
  ).toBe("Hôm qua · 31/12/2025");
  expect(notificationTime("2026-12-12T02:40:27Z")).toBe("09:40");
  expect(groupNotificationsByDay([])).toEqual([]);
});
