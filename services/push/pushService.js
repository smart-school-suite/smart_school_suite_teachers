// The app's push notification service: permission, the FCM token, incoming
// notifications from any source (shown once), and taps.
//
//   registerForPushNotifications()   get the token and send it to the API
//   askForPushPermission()           the phone's permission prompt, then the above
//   startPushNotifications({...})    listen for messages and taps (once, in React)
//   receiveRealtimeNotification(p)   hand in a notification that arrived over Ably
//   forgetDeviceOnServer()           on sign-out, while the session still works
//   unregisterPushNotifications()    on sign-out, after it
//   getPushState() / subscribePushState(fn)
//
// React code uses it through components/PushNotificationsBridge.jsx.

import AsyncStorage from "@react-native-async-storage/async-storage";
import { createDeduper } from "./dedupe";
import {
  deleteFcmToken,
  getFcmInitialNotification,
  getFcmToken,
  isFirebaseAvailable,
  onFcmForegroundMessage,
  onFcmNotificationOpened,
  onFcmTokenRefresh,
} from "./firebase";
import {
  configureForegroundPresentation,
  ensureAndroidChannel,
  getPermission,
  onNotificationTapped,
  presentLocalNotification,
  requestPermission,
  takeLaunchNotificationTap,
  tappedNotificationData,
} from "./localNotifications";
import { fromRealtimePayload, fromRemoteMessage, fromTappedData } from "./payload";
import {
  getPushTokenOwner,
  getStoredToken,
  isTokenDeletionPending,
  setPushTokenOwner,
  setTokenDeletionPending,
  storeToken,
  syncToken,
  unsyncToken,
} from "./tokenSync";

/** Shared by the foreground service and the background handler. */
export const notificationDeduper = createDeduper({ storage: AsyncStorage });

const log = (...args) => {
  if (__DEV__) console.log("[push]", ...args);
};

// ---------------------------------------------------------------------------
// State
//
// `permission`: "granted", "provisional", "denied", "undetermined",
// "unavailable" or "unknown" (not read yet). `registered`: the API has this
// phone's token (true), the last attempt failed (false), or not known (null).
// `problem`: why this phone gets no push: "no-firebase" (a build without
// Firebase, e.g. Expo Go), "no-token" (FCM gave none: usually no Google Play
// services or no internet), "not-registered" (the API did not take it), or null.

const noFirebase = () => (isFirebaseAvailable() ? null : "no-firebase");

let state = { permission: "unknown", canAskAgain: true, registered: null, problem: noFirebase() };
const stateListeners = new Set();

const setState = (patch) => {
  if (Object.keys(patch).every((key) => state[key] === patch[key])) return;
  state = { ...state, ...patch };
  stateListeners.forEach((fn) => fn(state));
};

export const getPushState = () => state;

export function subscribePushState(listener) {
  stateListeners.add(listener);
  return () => stateListeners.delete(listener);
}

// ---------------------------------------------------------------------------
// Permission and token
//
// Registering, refreshing and signing out run one after the other, so a
// registration still on its way can't finish after the sign-out that undoes it.

let queue = Promise.resolve();
const inOrder = (task) => {
  const run = queue.then(task, task);
  queue = run.catch(() => {});
  return run;
};

// A failed registration is tried again a few times while the app is open,
// then at the next return to the app or start-up.
export const RETRY_DELAYS_MS = [15_000, 60_000, 300_000];
let retry = { timer: null, attempt: 0 };

const stopRetrying = () => {
  if (retry.timer) clearTimeout(retry.timer);
  retry = { timer: null, attempt: 0 };
};

const retryLater = () => {
  if (retry.timer || retry.attempt >= RETRY_DELAYS_MS.length) return;
  const delay = RETRY_DELAYS_MS[retry.attempt];
  retry.attempt += 1;
  retry.timer = setTimeout(() => {
    retry.timer = null;
    registerForPushNotifications().catch(() => {});
  }, delay);
};

/** Worth trying again: no answer, a server error, or too many requests. */
const isTemporary = (error) => {
  const status = error?.response?.status;
  return !status || status >= 500 || status === 408 || status === 429;
};

async function adoptToken(token, force) {
  if (!token) {
    setState({ problem: "no-token" });
    retryLater();
    return;
  }
  if (token !== (await getStoredToken())) {
    await storeToken(token);
    log("FCM token:", token); // development builds only, to send test messages to
  }
  const result = await syncToken(token, { force });
  if (result.ok) {
    stopRetrying();
    setState({ registered: true, problem: null });
    if (result.sent) log("token sent to the server");
  } else if (result.error) {
    log("could not send the token to the server", result.error?.message);
    setState({ registered: false, problem: "not-registered" });
    if (isTemporary(result.error)) retryLater();
  }
}

/** Deletes the last teacher's token if that could not be done when they signed out. */
async function finishTokenDeletion() {
  if (!(await isTokenDeletionPending())) return;
  await deleteFcmToken();
  await setTokenDeletionPending(false);
}

/**
 * Reads the permission (never asks), gets the FCM token and makes sure the
 * API has it. Cheap when nothing changed, so it also runs whenever the app
 * comes back. The token is registered even without permission: the teacher
 * may allow notifications later in the phone's settings.
 */
export function registerForPushNotifications({ force = false } = {}) {
  return inOrder(async () => {
    try {
      const { status, canAskAgain } = await getPermission();
      setState({ permission: status, canAskAgain });
    } catch (error) {
      log("could not read the permission", error);
    }
    if (!isFirebaseAvailable()) return;
    try {
      await finishTokenDeletion();
      if (getPushTokenOwner()) await adoptToken(await getFcmToken(), force);
    } catch (error) {
      log("could not get the FCM token", error);
      if (!getPushTokenOwner()) return;
      setState({ problem: "no-token" });
      retryLater();
    }
  });
}

/** Shows the phone's permission prompt when it still can, then registers. */
export async function askForPushPermission() {
  try {
    const { status, canAskAgain } = await requestPermission();
    setState({ permission: status, canAskAgain });
  } catch (error) {
    log("could not ask for permission", error);
  }
  await registerForPushNotifications();
}

const FORGET_TIMEOUT_MS = 6000;

/**
 * Tells the API to stop pushing to this phone. Call it on sign-out while the
 * session is still valid. Never fails, and never holds up a sign-out for long.
 */
export async function forgetDeviceOnServer() {
  setPushTokenOwner(null); // nothing registers it again from here
  stopRetrying();
  let timer;
  const work = inOrder(() => unsyncToken({ tellServer: true })).catch((error) =>
    log("could not remove this phone from the server", error?.message),
  );
  await Promise.race([
    work,
    new Promise((resolve) => {
      timer = setTimeout(resolve, FORGET_TIMEOUT_MS);
    }),
  ]);
  clearTimeout(timer);
}

/**
 * After any sign-out, also one forced by an expired session: deletes the FCM
 * token, so nothing meant for this teacher reaches the phone any more even if
 * the API could not be told, and the next teacher gets a new one.
 */
export function unregisterPushNotifications() {
  setPushTokenOwner(null);
  stopRetrying();
  return inOrder(async () => {
    await unsyncToken({ tellServer: false });
    await storeToken(null);
    await notificationDeduper.clear();
    setState({ registered: null, problem: noFirebase() });
    if (!isFirebaseAvailable()) return;
    await setTokenDeletionPending(true);
    try {
      await finishTokenDeletion();
    } catch (error) {
      log("the FCM token will be deleted later", error);
    }
  });
}

// ---------------------------------------------------------------------------
// Incoming notifications

const receivedListeners = new Set();
const openedListeners = new Set();

/**
 * One path for every incoming notification: the first copy is shown (when it
 * has text) and reported; later copies, from FCM or Ably, are only reported
 * as duplicates. Returns true when this was the first copy.
 */
export async function handleIncomingNotification(n) {
  // Late, for a teacher who has signed out: not for whoever holds the phone now.
  if (!getPushTokenOwner()) return false;
  // Nothing to show: refresh data only, and leave the key unclaimed so a
  // visible copy that follows is still shown.
  if (!n.displayable) {
    receivedListeners.forEach((fn) => fn(n, { duplicate: false }));
    return false;
  }
  const first = await notificationDeduper.claim(n.key);
  receivedListeners.forEach((fn) => fn(n, { duplicate: !first }));
  if (!first) {
    log(`duplicate ${n.source} notification dropped:`, n.key);
    return false;
  }
  try {
    await presentLocalNotification(n);
  } catch (error) {
    log("could not show the notification", error);
  }
  return true;
}

/** An FCM message received while the app is in the foreground. */
export const receiveRemoteMessage = (message) => handleIncomingNotification(fromRemoteMessage(message));

/** A Laravel broadcast notification received over Ably (see realtime.js). */
export const receiveRealtimeNotification = (payload) => handleIncomingNotification(fromRealtimePayload(payload));

// ---------------------------------------------------------------------------
// Taps

// The same tap can be reported twice (on iOS both Firebase and
// expo-notifications see it, and a cold start is reported by both launch
// APIs), so a key opened in the last few seconds is not opened again.
const recentlyOpened = new Map();
const OPEN_WINDOW_MS = 5000;

function openNotification(n) {
  const now = Date.now();
  for (const [key, at] of recentlyOpened) if (now - at > OPEN_WINDOW_MS) recentlyOpened.delete(key);
  if (recentlyOpened.has(n.key)) return;
  recentlyOpened.set(n.key, now);
  // It was seen, so a copy arriving later over Ably does not pop up again.
  notificationDeduper.claim(n.key).catch(() => {});
  log("opened", n.key, "->", n.route);
  openedListeners.forEach((fn) => fn(n));
}

const openFromResponse = (response) => {
  const { data, ...shown } = tappedNotificationData(response);
  openNotification(fromTappedData(data, shown));
};

/**
 * Starts listening for notifications and taps. `onReceive(n, { duplicate })`
 * runs for every notification while the app is open; `onOpen(n)` once per
 * tap, including the tap that launched the app. Returns a function that stops
 * everything.
 */
export function startPushNotifications({ onReceive, onOpen }) {
  receivedListeners.add(onReceive);
  openedListeners.add(onOpen);
  configureForegroundPresentation();
  ensureAndroidChannel().catch(() => {});

  const stops = [
    onFcmForegroundMessage((message) => receiveRemoteMessage(message).catch(() => {})),
    onFcmTokenRefresh(() => registerForPushNotifications().catch(() => {})),
    onFcmNotificationOpened((message) => message && openNotification(fromRemoteMessage(message))),
    onNotificationTapped(openFromResponse),
  ];

  // The tap that launched the app: a notification the system showed for FCM,
  // or one the app showed itself.
  getFcmInitialNotification()
    .then((message) => message && openNotification(fromRemoteMessage(message)))
    .catch(() => {});
  takeLaunchNotificationTap()
    .then((response) => response && openFromResponse(response))
    .catch(() => {});

  return () => {
    stops.forEach((stop) => stop());
    receivedListeners.delete(onReceive);
    openedListeners.delete(onOpen);
  };
}
