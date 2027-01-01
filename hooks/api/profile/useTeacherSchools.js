import { useQuery } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import { getTeacherSchools } from "../../../services/account";

/** What each of the teacher's schools records about them, the one in use first. */
export const useTeacherSchools = () => {
  const teacherId = useSelector((state) => state.auth.user?.id);
  return useQuery({
    queryKey: ["teacher-schools", teacherId],
    queryFn: getTeacherSchools,
    enabled: !!teacherId,
  });
};
