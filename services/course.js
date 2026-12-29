import axiosInstance from "../axios/authAxios";

/** The courses the signed-in teacher teaches, grouped by semester. */
export const getTeacherCourses = async () => {
  const response = await axiosInstance.get("course/teacher/courses");
  return response.data;
};
