import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getPreferredTimes, savePreferredTimes } from "../../../services/semester";

/** Loaded anew each time the page opens: editing must start from what is saved now. */
export const usePreferredTimes = (teacherId, schoolSemesterId) =>
  useQuery({
    queryKey: ["preferred-times", teacherId, schoolSemesterId],
    queryFn: () => getPreferredTimes(schoolSemesterId),
    enabled: !!teacherId && !!schoolSemesterId,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });

/** Saves a semester's times, and shows them on the Semester tab at once. */
export const useSavePreferredTimes = (teacherId) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: savePreferredTimes,
    onSuccess: (saved, { schoolSemesterId }) => {
      queryClient.setQueryData(["semesters", "teacher", teacherId], (body) =>
        Array.isArray(body?.data)
          ? { ...body, data: body.data.map((row) => (row.id === schoolSemesterId ? { ...row, preferred_times: saved } : row)) }
          : body,
      );
    },
  });
};
