import { useQuery } from "@tanstack/react-query";
import { getUnreadNotificationCount } from "../../../services/notification";
import { UNREAD_COUNT_KEY } from "../../../utils/notificationCache";

/** The number on the bell, without loading the whole list for it. */
export const useUnreadNotificationCount = () =>
  useQuery({
    queryKey: UNREAD_COUNT_KEY,
    queryFn: getUnreadNotificationCount,
  });
