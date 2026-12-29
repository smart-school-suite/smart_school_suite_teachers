import axiosInstance from "../axios/authAxios";

/** { unread: [], read: [] } */
export const getAllNotification = async () => {
  const response = await axiosInstance.get("teacher/notifications");
  return response.data;
};

export const markAllNotificationsRead = async () => {
  const response = await axiosInstance.post("teacher/notification/read");
  return response.data;
};
