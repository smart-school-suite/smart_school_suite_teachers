import axiosInstance from "../axios/authAxios";

export const getAnnouncementLabels = async () => {
  const response = await axiosInstance.get("announcement-label");
  return response.data;
};

/** The announcements the signed-in teacher received, newest first. */
export const getTeacherAnnouncements = async () => {
  const response = await axiosInstance.get("announcement/teacher/announcements");
  return response.data;
};

export const markAnnouncementSeen = async (announcementId) => {
  const response = await axiosInstance.post(
    `announcement/teacher/announcements/${encodeURIComponent(announcementId)}/seen`,
  );
  return response.data;
};
