import axiosInstance from "../axios/authAxios";

/** The signed-in teacher's current and upcoming school events. */
export const getUpcomingSchoolEvents = async () => {
  const response = await axiosInstance.get("school-event/teacher/event-upcoming");
  return response.data;
};

/** Likes an event, or takes the like back: { event_id, likes_count, is_liked }. */
export const toggleSchoolEventLike = async (eventId) => {
  const response = await axiosInstance.post(`school-event/${encodeURIComponent(eventId)}/like`);
  return response.data;
};

/** One event the teacher is invited to. */
export const getTeacherSchoolEvent = async (eventId) => {
  const response = await axiosInstance.get(`school-event/teacher/events/${encodeURIComponent(eventId)}`);
  return response.data;
};
