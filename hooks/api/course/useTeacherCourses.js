import { useQuery } from "@tanstack/react-query";
import { getTeacherCourses } from "../../../services/course";

/** The signed-in teacher's courses by semester (raw API groups in data.data). */
export const useTeacherCourses = (teacherId) =>
  useQuery({
    queryKey: ["courses", "teacher", teacherId],
    queryFn: getTeacherCourses,
    enabled: !!teacherId,
  });
