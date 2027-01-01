import { useQuery } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import { getExamGrades } from "../../../services/exam";

/** The grade scale of one of the teacher's exams or resits, at any of their schools. */
export const useExamGrades = (examId) => {
  const teacherId = useSelector((state) => state.auth.user?.id);
  return useQuery({
    queryKey: ["exam-grades", teacherId, examId],
    queryFn: () => getExamGrades(examId),
    enabled: !!teacherId && !!examId,
    // The school may have set or changed them since.
    staleTime: 0,
  });
};
