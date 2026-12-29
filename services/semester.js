import axiosInstance from "../axios/authAxios";

/** Each class and semester the signed-in teacher teaches in, in all their schools. */
export const getTeacherSemesters = async () => {
  const response = await axiosInstance.get("school-semester/teacher/semesters");
  return response.data;
};

const preferredTimes = (schoolSemesterId) =>
  `school-semester/teacher/semesters/${encodeURIComponent(schoolSemesterId)}/preferred-times`;

/** What is needed to choose the times of one semester: { semester, days, periods, busy, copy_from }. */
export const getPreferredTimes = async (schoolSemesterId) => {
  const response = await axiosInstance.get(preferredTimes(schoolSemesterId));
  return response.data?.data ?? null;
};

/** Replaces the times of one semester; answers the saved { status, times }. */
export const savePreferredTimes = async ({ schoolSemesterId, times }) => {
  const response = await axiosInstance.put(preferredTimes(schoolSemesterId), { times });
  return response.data?.data ?? null;
};
