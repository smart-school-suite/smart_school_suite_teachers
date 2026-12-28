import axiosInstance from "../axios/authAxios";

/** The exams of the teacher's classes and those they invigilate, grouped by semester. */
export const getTeacherExams = async () => {
  const response = await axiosInstance.get("exam/teacher/exams");
  return response.data;
};

/** One exam's (or, with `resit`, one resit's) timetable: { exam, slots }. */
export const getTeacherExamTimetable = async (examId, resit = false) => {
  const response = await axiosInstance.get(
    `exam-timetable/teacher/${resit ? "resit" : "exam"}/${encodeURIComponent(examId)}/timetable`,
  );
  return response.data;
};
