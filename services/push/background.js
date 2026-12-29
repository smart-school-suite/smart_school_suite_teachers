// FCM messages received while the app is in the background or quit. Set up
// in index.js, before the app renders, so Android can run it headless.
//
// - A notification message (with a `notification` block, what the API sends)
//   is shown by the system; it is only recorded, so a copy arriving later is
//   not shown again.
// - A data-only message with text is shown by the app.
//
// iOS may never run this for a suspended or closed app: nothing the teacher
// must see depends on it.

import { setFcmBackgroundHandler } from "./firebase";
import { presentLocalNotification } from "./localNotifications";
import { fromRemoteMessage } from "./payload";
import { notificationDeduper } from "./pushService";
import { isTokenDeletionPending } from "./tokenSync";

export async function handleBackgroundMessage(message) {
  const n = fromRemoteMessage(message);
  if (!n.displayable) return; // silent: nothing to show or remember
  // Signed out while offline: this token is about to be deleted.
  if (await isTokenDeletionPending()) return;
  const first = await notificationDeduper.claim(n.key);
  const shownBySystem = Boolean(message?.notification?.title || message?.notification?.body);
  if (first && !shownBySystem) await presentLocalNotification(n);
}

export function registerBackgroundMessageHandler() {
  setFcmBackgroundHandler(handleBackgroundMessage);
}
