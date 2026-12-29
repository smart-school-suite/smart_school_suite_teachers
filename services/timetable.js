import axiosInstance from "../axios/authAxios";

/**
 * The signed-in teacher's semester, weekly lessons across all their classes,
 * exam papers still to come and the days each class is in exams.
 */
export const getTeacherTimetable = async () => {
  const response = await axiosInstance.get("semester-timetable/teacher/current");
  return response.data;
};
