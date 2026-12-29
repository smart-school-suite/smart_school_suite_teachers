import { useQuery } from "@tanstack/react-query";
import { getAllNotification } from "../../../services/notification";
import { NOTIFICATIONS_KEY } from "../../../utils/notificationCache";

export const useGetAllNotifications = () =>
  useQuery({
    queryKey: NOTIFICATIONS_KEY,
    queryFn: getAllNotification,
  });
