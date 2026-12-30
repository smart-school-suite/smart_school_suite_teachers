import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getNotificationPreferences, sendTestNotification, updateNotificationPreferences } from "../../../services/notification";
import { applyPreferenceChanges } from "../../../utils/notificationPreferences";

// Not under "notifications": a new notification doesn't change these.
const preferencesKey = (teacherId) => ["notification-preferences", teacherId];

/** The teacher's push preferences (raw API body; read with toPreferences). */
export const useNotificationPreferences = (teacherId) =>
  useQuery({
    queryKey: preferencesKey(teacherId),
    queryFn: getNotificationPreferences,
    enabled: !!teacherId,
  });

/**
 * Changes preferences ({ push_enabled?, categories? }). The switch moves at
 * once; on failure it moves back, and on success the server's summary is kept.
 */
export const useUpdateNotificationPreferences = (teacherId) => {
  const queryClient = useQueryClient();
  const key = preferencesKey(teacherId);
  return useMutation({
    mutationFn: updateNotificationPreferences,
    // One after the other, so quick taps can't be saved in the wrong order.
    scope: { id: "notification-preferences" },
    onMutate: async (changes) => {
      await queryClient.cancelQueries({ queryKey: key });
      queryClient.setQueryData(key, (body) => applyPreferenceChanges(body, changes));
    },
    onError: () => queryClient.invalidateQueries({ queryKey: key }),
    onSuccess: (body) => {
      // Another change still on its way is not in this answer yet.
      const last = queryClient.isMutating({ predicate: (m) => m.options.scope?.id === "notification-preferences" }) <= 1;
      if (last && body?.data?.categories) queryClient.setQueryData(key, body);
    },
  });
};

export const useSendTestNotification = () => useMutation({ mutationFn: sendTestNotification });
