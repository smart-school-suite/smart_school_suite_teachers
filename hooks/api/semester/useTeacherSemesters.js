import { useQuery } from "@tanstack/react-query";
import { getTeacherSemesters } from "../../../services/semester";

/** The signed-in teacher's semesters (raw API rows in data.data). */
export const useTeacherSemesters = (teacherId) =>
  useQuery({
    queryKey: ["semesters", "teacher", teacherId],
    queryFn: getTeacherSemesters,
    enabled: !!teacherId,
  });
