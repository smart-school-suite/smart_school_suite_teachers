import { Linking } from "react-native";
import { useSelector } from "react-redux";
import { askForPushPermission, pushStatus, registerForPushNotifications } from "../services/push";

/** Whether this phone gets notifications (see pushStatus), and what the teacher can do about it. */
export function usePushNotifications() {
  const push = useSelector((state) => state.notification.push);
  return {
    status: pushStatus(push),
    problem: push.problem,
    allow: askForPushPermission,
    openSettings: () => Linking.openSettings(),
    reconnect: () => registerForPushNotifications({ force: true }),
  };
}
