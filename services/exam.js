import axiosInstance from "../axios/authAxios";
import { BRANCH_HEADER } from "../utils/schoolBranches";

/** The exams of the teacher's classes and those they invigilate, grouped by semester. */
export const getTeacherExams = async () => {
  const response = await axiosInstance.get("exam/teacher/exams");
  return response.data;
};

/** One exam's (or, with `resit`, one resit's) timetable, at `branchId` or the current school: { exam, slots }. */
export const getTeacherExamTimetable = async (examId, resit = false, branchId = null) => {
  const response = await axiosInstance.get(
    `exam-timetable/teacher/${resit ? "resit" : "exam"}/${encodeURIComponent(examId)}/timetable`,
    // Only this request: the school the app works in stays the same.
    branchId ? { headers: { [BRANCH_HEADER]: branchId }, tryBranch: true } : undefined,
  );
  return response.data;
};
