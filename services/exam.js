import axiosInstance from "../axios/authAxios";
import { BRANCH_HEADER } from "../utils/schoolBranches";

/** The exams the teacher's courses are written in, at all their schools, grouped by semester. */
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

/** An exam's (or resit's) grade scale: { max_score, ca_max, grades }. No grades until the school sets them. */
export const getExamGrades = async (examId) => (await axiosInstance.get(`exam/teacher/exams/${encodeURIComponent(examId)}/grades`)).data;

const marksUrl = (examId, courseId) => `exam/teacher/exams/${encodeURIComponent(examId)}/courses/${encodeURIComponent(courseId)}/marks`;

/** The mark sheet of one of the teacher's courses in an exam: every student, and the grades. */
export const getMarks = async (examId, courseId) => (await axiosInstance.get(marksUrl(examId, courseId))).data;

/** Saves `marks` ([{ candidate_id, mark }], null removes one), all or none; answers the sheet as it now is. */
export const saveMarks = async (examId, courseId, marks) => (await axiosInstance.put(marksUrl(examId, courseId), { marks })).data;
