import { useState } from "react";
import { SheetManager } from "react-native-actions-sheet";
import Button from "../../components/ui/Button";
import Sheet from "../../components/ui/Sheet";
import { usePushNotifications } from "../../hooks/usePushNotifications";

const CONTENT = {
  ask: {
    title: "Get notified on this phone",
    subtitle: "Know when your school needs something, such as your preferred teaching times, even when the app is closed.",
    action: "Turn on notifications",
  },
  off: {
    title: "Notifications are off",
    subtitle: "They are turned off for this app in your phone's settings. You can still read them in the app.",
    action: "Open phone settings",
  },
  disconnected: {
    title: "This phone isn't connected",
    subtitle: "We couldn't set up notifications on this phone. Check your internet connection and try again.",
    action: "Try again",
  },
  checking: { title: "Setting up notifications", subtitle: "This only takes a moment." },
  on: { title: "Notifications are on", subtitle: "This phone gets your school's notifications, even when the app is closed." },
  unavailable: {
    title: "Not available here",
    subtitle: "This version of the app can't receive notifications on this phone. You can still read them in the app.",
  },
};

/**
 * Notifications on this phone: explains them before the phone's own prompt
 * (which can only be shown once), and later says whether they work. Opened
 * once after the first sign-in, and from Settings.
 */
export default function PhoneNotificationsSheet({ sheetId }) {
  const { status, allow, openSettings, reconnect } = usePushNotifications();
  const [busy, setBusy] = useState(false);
  const { title, subtitle, action } = CONTENT[status];
  const close = () => SheetManager.hide(sheetId);

  const act = async () => {
    if (status === "disconnected") {
      setBusy(true);
      await reconnect().catch(() => {});
      setBusy(false);
      return;
    }
    await close();
    if (status === "ask") await allow();
    else await openSettings();
  };

  return (
    <Sheet
      id={sheetId}
      title={title}
      subtitle={subtitle}
      footer={
        <>
          {action ? <Button label={action} onPress={act} busy={busy} /> : null}
          <Button kind={action ? "plain" : "primary"} label={action ? "Not now" : "Done"} onPress={close} />
        </>
      }
    />
  );
}
