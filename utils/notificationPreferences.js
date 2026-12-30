// What the Notifications settings screen shows for GET/PUT
// teacher/notification-preferences. Only push can be switched off: the
// in-app list and live updates always get every notification.

/** Categories teachers get, in the order shown; anything else is shown after them. */
export const CATEGORY_INFO = {
  teaching: { label: "Courses and teaching times", hint: "Courses given to you or removed, and requests for your preferred times" },
  timetable: { label: "Class timetable", hint: "When your lessons are published or change" },
  exams: { label: "Exams and resits", hint: "Exam timetables and the papers you invigilate" },
  announcements: { label: "Announcements", hint: "News and notices from your school" },
  events: { label: "School events", hint: "Events you're invited to" },
  academic: { label: "Semesters and specialties", hint: "New semesters, changed dates and your specialties" },
  elections: { label: "Elections", hint: "Applications, voting and results" },
  account: { label: "Account", hint: "Changes to your account and your schools" },
};

/** Categories that never reach a teacher. */
const HIDDEN = new Set(["fees"]);

const titleCase = (key) => {
  const s = String(key).replace(/[_-]+/g, " ").trim();
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : "Other";
};

/** API body -> { pushEnabled, categories: [{ key, label, hint, enabled }] } (null while there is no data). */
export function toPreferences(body) {
  const data = body?.data ?? body;
  if (!data || typeof data !== "object" || !Array.isArray(data.categories)) return null;
  const order = Object.keys(CATEGORY_INFO);
  const place = (key) => (order.includes(key) ? order.indexOf(key) : order.length);
  const categories = data.categories
    .filter((c) => c && typeof c.category === "string" && !HIDDEN.has(c.category))
    .map((c) => ({
      key: c.category,
      label: CATEGORY_INFO[c.category]?.label ?? titleCase(c.category),
      hint: CATEGORY_INFO[c.category]?.hint ?? null,
      enabled: c.enabled !== false,
    }))
    .sort((a, b) => place(a.key) - place(b.key));
  return { pushEnabled: data.push_enabled !== false, categories };
}

/** The cached API body with `changes` ({ push_enabled?, categories? }) applied, for an optimistic update. */
export function applyPreferenceChanges(body, changes) {
  const data = body?.data;
  if (!data || !Array.isArray(data.categories)) return body;
  return {
    ...body,
    data: {
      ...data,
      ...("push_enabled" in changes ? { push_enabled: changes.push_enabled } : null),
      categories: data.categories.map((c) =>
        changes.categories && c.category in changes.categories ? { ...c, enabled: changes.categories[c.category] } : c,
      ),
    },
  };
}

/**
 * What the screen says about this phone (see services/push/status.js).
 * `action` names what its button does: "allow", "openSettings" or "reconnect".
 */
export function phoneStatusInfo(status, problem = null) {
  switch (status) {
    case "on":
      return { tone: "good", title: "Allowed on this phone", text: "Alerts you turn on below will show on this phone." };
    case "ask":
      return { tone: "ask", title: "Not allowed yet", text: "Allow notifications so alerts can show on this phone.", action: "allow", button: "Allow notifications" };
    case "off":
      return {
        tone: "bad",
        title: "Blocked on this phone",
        text: "Your phone is blocking alerts from SSS Teachers. Allow notifications in your phone's settings to get them.",
        action: "openSettings",
        button: "Open phone settings",
      };
    case "disconnected":
      return {
        tone: "bad",
        ...(problem === "no-token"
          ? { title: "Can't connect for alerts", text: "This phone couldn't get a push address. Check your internet connection and that Google Play services is up to date, then try again." }
          : { title: "Not connected for alerts", text: "The school's server hasn't received this phone yet, so alerts can't reach it. Check your internet connection and try again." }),
        action: "reconnect",
        button: "Try again",
      };
    case "app-open-only":
      return {
        tone: "ask",
        title: "Only while the app is open",
        text: "This is a test version of the app that can't get alerts when it is closed. Install the full app to get them.",
      };
    case "unavailable":
      return { tone: null, title: "Not available here", text: "Phone alerts work in the mobile app. You'll still see every notification in the app." };
    default:
      return { tone: null, title: "Checking this phone…", text: null };
  }
}
