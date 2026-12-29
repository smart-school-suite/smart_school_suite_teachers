import { useQuery } from "@tanstack/react-query";
import { getTeacherExams } from "../../../services/exam";

/** The signed-in teacher's exams by semester (raw API groups in data.data). */
export const useTeacherExams = (teacherId) =>
  useQuery({
    queryKey: ["exams", "teacher", teacherId],
    queryFn: getTeacherExams,
    enabled: !!teacherId,
  });
