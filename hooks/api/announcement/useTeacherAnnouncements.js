import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getTeacherAnnouncements, markAnnouncementSeen } from "../../../services/announcement";

export const STUDENT_ANNOUNCEMENTS_KEY = ["announcements", "teacher"];

/** The signed-in teacher's announcements (raw API rows in data.data). */
export const useTeacherAnnouncements = (teacherId) =>
  useQuery({
    queryKey: [...STUDENT_ANNOUNCEMENTS_KEY, teacherId],
    queryFn: getTeacherAnnouncements,
    enabled: !!teacherId,
  });

/**
 * Marks an announcement seen. The list shows it read straight away; if the
 * request fails it goes back to unread on the next refetch.
 */
export const useMarkAnnouncementSeen = (teacherId) => {
  const queryClient = useQueryClient();
  const key = [...STUDENT_ANNOUNCEMENTS_KEY, teacherId];
  return useMutation({
    mutationFn: markAnnouncementSeen,
    onMutate: async (announcementId) => {
      await queryClient.cancelQueries({ queryKey: key });
      const seenAt = new Date().toISOString();
      queryClient.setQueryData(key, (old) =>
        old && Array.isArray(old.data)
          ? {
              ...old,
              data: old.data.map((row) =>
                (row?.announcement_id ?? row?.announcement?.id) === announcementId && !row.seen_at
                  ? { ...row, seen_at: seenAt }
                  : row,
              ),
            }
          : old,
      );
    },
    onError: () => queryClient.invalidateQueries({ queryKey: key }),
  });
};
