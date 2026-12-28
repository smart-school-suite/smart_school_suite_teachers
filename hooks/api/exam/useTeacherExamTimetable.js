import { useQuery } from "@tanstack/react-query";
import { getTeacherExamTimetable } from "../../../services/exam";

/** One exam's timetable, or a resit's with `resit` ({ exam, slots } in data.data). */
export const useTeacherExamTimetable = (teacherId, examId, resit) =>
  useQuery({
    queryKey: ["exam-timetable", teacherId, resit ? "resit" : "exam", examId],
    queryFn: () => getTeacherExamTimetable(examId, resit),
    enabled: !!teacherId && !!examId,
  });
