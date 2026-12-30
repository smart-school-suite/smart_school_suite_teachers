import { useQuery } from "@tanstack/react-query";
import { getTeacherExamTimetable } from "../../../services/exam";

/** One exam's timetable, or a resit's with `resit` ({ exam, slots } in data.data). */
export const useTeacherExamTimetable = (teacherId, examId, resit, branchId) =>
  useQuery({
    queryKey: ["exam-timetable", teacherId, resit ? "resit" : "exam", examId],
    queryFn: () => getTeacherExamTimetable(examId, resit, branchId),
    enabled: !!teacherId && !!examId,
  });
