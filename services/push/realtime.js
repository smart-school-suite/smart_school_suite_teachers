// Realtime in-app notifications over Ably, while the app is open.
//
//   startRealtimeNotifications({ http, teacherId, ... })  -> stop()
//
// The API stores every notification for the in-app list, broadcasts it on
// the teacher's private Ably channel and, when the teacher has a device,
// pushes it through FCM. This listens on that channel and hands each
// notification to the push service (receiveRealtimeNotification), which
// shows it once whichever of Ably and FCM delivers it first.
//
// Authentication: the app never holds an Ably key. The Ably client asks the
// API for a token request (GET auth/ably-token, with the teacher's own
// session); the token can only subscribe to the teacher's own channels.
//
// While the app is in the background the connection is closed: FCM covers
// that time, and nothing would be shown anyway. When the app comes back, or
// the connection is restored after a drop, onResync() lets the app refetch
// what it may have missed.
//
// React code uses it through components/PushNotificationsBridge.jsx.

import { createClient, ErrorInfo } from "@ably/pubsub-device";
import { AppState } from "react-native";
import { receiveRealtimeNotification } from "./pushService";

/** The API route that returns an Ably token request (relative to API_URL). */
export const ABLY_TOKEN_PATH = "auth/ably-token";

/** Laravel's broadcast channel for a teacher's notifications, as Ably names it. */
export const notificationChannelName = (teacherId) => `private:App.Models.Teacher.${teacherId}`;

const log = (...args) => {
  if (typeof __DEV__ !== "undefined" && __DEV__) console.log("[realtime]", ...args);
};

let clientFactory = createClient;
/** For tests: replace the Ably client factory. */
export function setRealtimeClientFactory(factory) {
  clientFactory = factory ?? createClient;
}

/**
 * Ably's authCallback, backed by the API: returns the token request the API
 * signs for the signed-in teacher. A failure is passed back as an error with
 * the HTTP status, so Ably retries later instead of connecting without auth.
 */
export function apiAuthCallback(http) {
  return (_tokenParams, callback) => {
    http
      .get(ABLY_TOKEN_PATH)
      .then((response) => callback(null, response.data))
      .catch((error) => {
        const status = error?.response?.status;
        callback(
          new ErrorInfo(
            `Could not get an Ably token from the API${status ? ` (HTTP ${status})` : ""}`,
            40170,
            status ?? 500,
          ),
          null,
        );
      });
  };
}

/**
 * The notification a message carries, or null if it is not one. Told by its
 * content, not its name: Laravel names most of them BroadcastNotificationCreated,
 * but a notification may choose its own (the API's test one does).
 */
export function notificationFromMessage(message) {
  let data = message?.data;
  if (typeof data === "string") {
    try {
      data = JSON.parse(data);
    } catch {
      return null;
    }
  }
  return data && typeof data === "object" && data.id && (data.title || data.body) ? data : null;
}

/**
 * Connects to Ably and listens on the teacher's notification channel.
 *
 * @param {Object} options
 * @param {{ get(path: string): Promise<{ data: any }> }} options.http  The app's authenticated API client.
 * @param {string|number} options.teacherId
 * @param {(payload: object) => any} [options.onReceive]  Gets each notification's payload.
 * @param {() => void} [options.onResync]  After a reconnection or a return to the
 *   foreground: notifications may have been missed, refetch the list.
 * @param {{ currentState: string, addEventListener(type, fn): { remove(): void } }} [options.appState]
 * @returns {() => void} stops listening and closes the connection.
 */
export function startRealtimeNotifications({
  http,
  teacherId,
  onReceive = receiveRealtimeNotification,
  onResync = () => {},
  appState = AppState,
} = {}) {
  if (!http || teacherId === null || teacherId === undefined || String(teacherId) === "") {
    return () => {};
  }

  const inForeground = () => appState?.currentState !== "background";

  let client;
  try {
    client = clientFactory({
      clientId: String(teacherId),
      authCallback: apiAuthCallback(http),
      autoConnect: inForeground(),
      // The app only listens; it never publishes.
      echoMessages: false,
    });
  } catch (error) {
    log("could not create the Ably client", error);
    return () => {};
  }

  let stopped = false;
  const channel = client.channels.get(notificationChannelName(teacherId));

  const listener = (message) => {
    if (stopped) return;
    const payload = notificationFromMessage(message);
    if (!payload) return;
    Promise.resolve()
      .then(() => onReceive(payload))
      .catch((error) => log("could not handle a notification", error));
  };

  const attach = () =>
    channel.subscribe(listener).catch((error) => log("could not subscribe to", channel.name, error));
  attach();

  // A connection restored after a drop may have missed notifications (Ably
  // only replays the last two minutes): refetch. Not on the first connection.
  let connectedBefore = false;
  const onConnectionChange = (change) => {
    if (stopped) return;
    if (change?.current === "connected") {
      if (connectedBefore) onResync();
      connectedBefore = true;
    } else if (change?.current === "failed") {
      log("connection failed", change?.reason);
    }
  };
  client.connection.on(onConnectionChange);

  let lastAppState = appState?.currentState;
  const appStateSubscription = appState?.addEventListener?.("change", (next) => {
    if (stopped) return;
    const wasBackground = lastAppState === "background";
    lastAppState = next;
    if (next === "background") {
      client.connection.close();
    } else if (next === "active" && wasBackground) {
      client.connection.connect();
      // Closing the connection detached the channel: attach it again.
      attach();
    }
  });

  return () => {
    if (stopped) return;
    stopped = true;
    appStateSubscription?.remove?.();
    try {
      client.connection.off(onConnectionChange);
      channel.unsubscribe(listener);
      client.close();
    } catch (error) {
      log("could not close the Ably client", error);
    }
  };
}
