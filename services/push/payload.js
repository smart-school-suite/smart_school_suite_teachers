// Turns every kind of incoming notification (an FCM RemoteMessage, a Laravel
// broadcast over Ably, a tapped notification) into one shape, works out the
// key used to spot the same notification arriving twice, and the screen a
// tap opens.
//
// Pure functions only: no React Native imports, so they run anywhere.

/**
 * @typedef {Object} AppNotification
 * @property {string} key      Identity used to drop duplicates (see notificationKey).
 * @property {string|null} id  The Laravel notification id when the sender gave one.
 * @property {string} title
 * @property {string} body
 * @property {string|null} type  The notification's type (e.g. "availability_request").
 * @property {Record<string, string>} data  The sender's data, values as strings.
 * @property {string} route    Where a tap leads (an Expo Router path).
 * @property {"fcm"|"realtime"|"local"} source
 * @property {boolean} displayable  Has text to show. A message without any (or with
 *   data.silent = "true") only refreshes data.
 */

const APP_NAME = "SSS Teachers";
const str = (v) => (v === null || v === undefined ? "" : String(v)).trim();
/** The in-app list shows **bold**; a phone's notification can't. */
const plain = (v) => str(v).replace(/\*\*/g, "");

const isDisplayable = (data, ...texts) => texts.some(Boolean) && str(data.silent).toLowerCase() !== "true";

// The API puts the in-app row's id on broadcasts as `id` and in FCM data as
// `notification_id`, so both copies of a notification share one key.
const idOf = (data) => str(data.notification_id) || str(data.id) || null;

/** FCM data values are always strings; nested values are kept as JSON. */
const flattenData = (data) => {
  const out = {};
  if (!data || typeof data !== "object") return out;
  for (const [k, v] of Object.entries(data)) {
    if (v === null || v === undefined) continue;
    out[k] = typeof v === "object" ? JSON.stringify(v) : String(v);
  }
  return out;
};

// Content keys (no id from the sender) only stand for "the same text just
// now", so they are kept briefly; see dedupe.js.
export const CONTENT_KEY_PREFIX = "c:";

/** The Laravel id if there is one, else the FCM message id, else the text. */
export function notificationKey({ id, messageId, title, body }) {
  if (id) return `n:${id}`;
  if (messageId) return `m:${messageId}`;
  return `${CONTENT_KEY_PREFIX}${str(title).toLowerCase()}|${str(body).toLowerCase()}`;
}

// ---------------------------------------------------------------------------
// Where a tap leads

export const DEFAULT_ROUTE = "/notification/Notification";

// The screens a notification may open, exactly as they exist in app/. The
// API's `route` is written for the students app as well (elections, fees...),
// so one that is not a screen here is ignored rather than followed.
const ID = "[A-Za-z0-9_-]{1,64}";
const ALLOWED_ROUTES = [
  /^\/(Home|Semester|Schedule|Exam|Course|setting)$/,
  /^\/notification\/Notification$/,
  new RegExp(`^/event/${ID}$`),
  new RegExp(`^/exam/(exam|resit)-timetable/${ID}$`),
  new RegExp(`^/preferred-times/${ID}$`),
];

const safeId = (v) => (new RegExp(`^${ID}$`).test(str(v)) ? str(v) : null);

/** A sender-provided route, if it is one of this app's screens. */
export function sanitizeRoute(value) {
  // Deep links in the app's scheme are accepted too: sssteachers://event/...
  const route = str(value).replace(/^sssteachers:\/\//i, "/");
  return ALLOWED_ROUTES.some((allowed) => allowed.test(route)) ? route : null;
}

// Matched in order against the notification's type, category and Laravel
// class (the types are listed in the API's config/push.php).
const ROUTE_RULES = [
  // No election screens here. First: "election_results" are not exam results.
  { match: /election|candidac|vot(e|ing)/i, route: () => DEFAULT_ROUTE },
  { match: /availability/i, route: () => "/Semester" },
  { match: /resit.?timetable/i, route: ({ resitExamId }) => (resitExamId ? `/exam/resit-timetable/${resitExamId}` : "/Exam") },
  { match: /exam.?timetable/i, route: ({ examId }) => (examId ? `/exam/exam-timetable/${examId}` : "/Exam") },
  { match: /exam|resit|result/i, route: () => "/Exam" },
  // Before the timetable rule: "scheduled_event" is not a timetable.
  { match: /event/i, route: ({ eventId }) => (eventId ? `/event/${eventId}` : DEFAULT_ROUTE) },
  { match: /announcement/i, route: () => DEFAULT_ROUTE },
  { match: /subscription|renewal/i, route: () => "/setting" },
  { match: /specialty|course/i, route: () => "/Course" },
  { match: /timetable/i, route: () => "/Schedule" },
  { match: /semester/i, route: () => "/Semester" },
];

/**
 * The screen a notification opens: the sender's `route` when it is a screen
 * of this app, else one picked from its type, else the notifications list.
 */
export function routeForNotification(data = {}) {
  const explicit = sanitizeRoute(data.route);
  if (explicit) return explicit;
  // Not the category: it is broader than the type ("academic", "teaching").
  const hint = `${str(data.type)} ${str(data.laravel_type).split("\\").pop()}`;
  const rule = ROUTE_RULES.find((r) => r.match.test(hint));
  if (!rule) return DEFAULT_ROUTE;
  return rule.route({
    examId: safeId(data.exam_id),
    resitExamId: safeId(data.resit_exam_id),
    eventId: safeId(data.event_id),
  });
}

// ---------------------------------------------------------------------------
// Normalising each source

/**
 * An FCM RemoteMessage ({ messageId, data, notification }) -> AppNotification.
 * Works for notification messages, data-only messages, and the RemoteMessage
 * handed back when a notification is tapped.
 */
export function fromRemoteMessage(message, source = "fcm") {
  const data = flattenData(message?.data);
  const id = idOf(data);
  const title = plain(message?.notification?.title) || plain(data.title);
  const body = plain(message?.notification?.body) || plain(data.body) || plain(data.message);
  return {
    key: notificationKey({ id, messageId: str(message?.messageId), title, body }),
    id,
    title: title || APP_NAME,
    body,
    type: str(data.type) || null,
    data,
    route: routeForNotification(data),
    source,
    displayable: isDisplayable(data, title, body),
  };
}

/**
 * A Laravel broadcast notification (what Ably delivers on the teacher's
 * private channel): toBroadcast()'s fields plus `id` (the in-app row's id)
 * and `type`, which is the PHP class unless the notification names its own.
 */
export function fromRealtimePayload(payload) {
  const data = flattenData(payload);
  if (data.type?.includes("\\")) {
    data.laravel_type = data.type;
    delete data.type;
  }
  const id = idOf(data);
  const title = plain(data.title);
  const body = plain(data.body) || plain(data.message);
  return {
    key: notificationKey({ id, title, body }),
    id,
    title: title || APP_NAME,
    body,
    type: data.type || null,
    data,
    route: routeForNotification(data),
    source: "realtime",
    displayable: isDisplayable(data, title, body),
  };
}

// Marks the copy this app shows itself, so the foreground handler can tell it
// from a remote notification and a tap can be traced back to its key.
export const LOCAL_MARKER = "__sss_key";

/** The data attached to a notification the app shows itself. */
export const toLocalData = (n) => ({ ...n.data, [LOCAL_MARKER]: n.key, route: n.route });

/** A tapped notification's data (local or remote) -> AppNotification. */
export function fromTappedData(data, { title, body, messageId } = {}) {
  const n = fromRemoteMessage({ data, notification: { title, body }, messageId }, "local");
  return n.data[LOCAL_MARKER] ? { ...n, key: n.data[LOCAL_MARKER] } : n;
}
