import axiosInstance from "../axios/authAxios";

/** { unread: [], read: [] } */
export const getAllNotification = async () => {
  const response = await axiosInstance.get("teacher/notifications");
  return response.data;
};

/** How many notifications are unread. */
export const getUnreadNotificationCount = async () => {
  const response = await axiosInstance.get("teacher/notifications/unread-count");
  return Number(response.data?.data?.unread) || 0;
};

/** Marks up to 100 notifications read. Ones already read are left alone. */
export const markNotificationsRead = async (ids) => {
  const response = await axiosInstance.post("teacher/notifications/mark-read", { ids });
  return response.data;
};

export const markAllNotificationsRead = async () => {
  const response = await axiosInstance.post("teacher/notification/read");
  return response.data;
};
