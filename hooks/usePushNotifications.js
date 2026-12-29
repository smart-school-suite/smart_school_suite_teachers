import { Linking } from "react-native";
import { useSelector } from "react-redux";
import { askForPushPermission, pushStatus, registerForPushNotifications } from "../services/push";

/** Whether this phone gets notifications (see pushStatus), and what the teacher can do about it. */
export function usePushNotifications() {
  const status = pushStatus(useSelector((state) => state.notification.push));
  return {
    status,
    allow: askForPushPermission,
    openSettings: () => Linking.openSettings(),
    reconnect: () => registerForPushNotifications({ force: true }),
  };
}
