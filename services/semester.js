import axiosInstance from "../axios/authAxios";

/** The semesters the signed-in teacher teaches in, each with its classes. */
export const getTeacherSemesters = async () => {
  const response = await axiosInstance.get("school-semester/teacher/semesters");
  return response.data;
};
