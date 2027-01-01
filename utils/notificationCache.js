// The notification list and the unread count as React Query keeps them, and
// how a new or a read notification changes both at once, before the API is
// asked again. The API stays the source of truth: every change here is
// followed by a refetch.

export const NOTIFICATIONS_KEY = ["notifications"];
export const UNREAD_COUNT_KEY = ["notifications", "unread-count"];

const rows = (value) => (Array.isArray(value) ? value : []);
const has = (list, id) => list.some((row) => String(row?.id) === String(id));

/** GET teacher/notifications's body with a new notification on top; unchanged if it is already there. */
export function addToList(body, notification, now = new Date()) {
  if (!body?.data || !notification?.id) return body;
  const unread = rows(body.data.unread);
  if (has(unread, notification.id) || has(rows(body.data.read), notification.id)) return body;
  const { id, title, body: text, type, data } = notification;
  const row = {
    id,
    type: data?.laravel_type ?? "",
    data: { ...data, ...(type ? { type } : null), title, body: data?.body ?? text },
    read_at: null,
    created_at: now.toISOString(),
  };
  return { ...body, data: { ...body.data, unread: [row, ...unread] } };
}

/** The same body with these notifications read (`ids` null: all of them). */
export function markListRead(body, ids = null, now = new Date()) {
  if (!body?.data) return body;
  const wanted = ids && new Set(ids.map(String));
  const isRead = (row) => !wanted || wanted.has(String(row?.id));
  const unread = rows(body.data.unread);
  const moved = unread.filter(isRead);
  if (!moved.length) return body;
  const at = now.toISOString();
  return {
    ...body,
    data: {
      ...body.data,
      unread: unread.filter((row) => !isRead(row)),
      read: [...moved.map((row) => ({ ...row, read_at: at })), ...rows(body.data.read)],
    },
  };
}

/** Which of these ids the list has as unread. */
export const unreadAmong = (body, ids) => {
  const wanted = new Set(ids.map(String));
  return rows(body?.data?.unread).map((row) => String(row?.id)).filter((id) => wanted.has(id));
};

/** A new notification arrived: on the list and in the count at once. */
export function cacheIncoming(queryClient, notification) {
  if (!notification?.id) return;
  const list = queryClient.getQueryData(NOTIFICATIONS_KEY);
  const next = addToList(list, notification);
  // Already listed (a refetch was quicker): it is in the count too.
  if (list && next === list) return;
  queryClient.setQueryData(NOTIFICATIONS_KEY, next);
  queryClient.setQueryData(UNREAD_COUNT_KEY, (count) => (typeof count === "number" ? count + 1 : count));
}

/** These were read (`ids` null: all). Returns a function that puts everything back. */
export function cacheRead(queryClient, ids = null) {
  const list = queryClient.getQueryData(NOTIFICATIONS_KEY);
  const count = queryClient.getQueryData(UNREAD_COUNT_KEY);
  const next = markListRead(list, ids);
  queryClient.setQueryData(NOTIFICATIONS_KEY, next);
  if (typeof count === "number") {
    const left = !ids ? 0 : list ? count - (rows(list.data?.unread).length - rows(next.data?.unread).length) : count - ids.length;
    queryClient.setQueryData(UNREAD_COUNT_KEY, Math.max(0, left));
  }
  return () => {
    queryClient.setQueryData(NOTIFICATIONS_KEY, list);
    queryClient.setQueryData(UNREAD_COUNT_KEY, count);
  };
}

/** Everything else on screen that a notification makes stale, by its type. */
export function queriesToRefresh(notification) {
  const hint = `${notification?.type ?? ""} ${notification?.data?.laravel_type ?? ""}`.toLowerCase();
  const keys = [];
  if (/exam|resit/.test(hint)) keys.push(["exams"], ["exam-timetable"]);
  else if (hint.includes("timetable")) keys.push(["timetable"]);
  if (/semester|availability|timetable/.test(hint)) keys.push(["semesters"], ["preferred-times"]);
  if (/specialty|course/.test(hint)) keys.push(["courses"], ["teacher-schools"]);
  if (hint.includes("announcement")) keys.push(["announcements"]);
  if (hint.includes("event")) keys.push(["events"]);
  if (/subscri|renewal/.test(hint)) keys.push(["account-activation"]);
  return keys;
}
