import { useQuery } from "@tanstack/react-query";
import { getSchoolBranches } from "../../../services/account";

/** The school branches the teacher works in, for choosing one in Settings. */
export const useSchoolBranches = (teacherId) =>
  useQuery({
    queryKey: ["school-branches", teacherId],
    queryFn: getSchoolBranches,
    enabled: !!teacherId,
    staleTime: 5 * 60 * 1000,
  });
