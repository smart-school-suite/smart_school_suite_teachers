import axiosInstance from "../axios/authAxios";

/**
 * The signed-in teacher's classes and semesters at every school, their weekly
 * lessons, exam papers still to come and the days each class is in exams.
 */
export const getTeacherSchedule = async () => {
  const response = await axiosInstance.get("semester-timetable/teacher/schedule");
  return response.data;
};
