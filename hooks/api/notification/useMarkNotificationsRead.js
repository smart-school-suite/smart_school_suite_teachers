import { useMutation, useQueryClient } from "@tanstack/react-query";
import { markAllNotificationsRead, markNotificationsRead } from "../../../services/notification";
import { NOTIFICATIONS_KEY, cacheRead } from "../../../utils/notificationCache";

/**
 * mutate(ids) marks these notifications read, mutate() all of them. The list
 * and the bell update at once and are refetched afterwards; on failure they
 * go back to what they were.
 */
export const useMarkNotificationsRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids) => (ids ? markNotificationsRead(ids) : markAllNotificationsRead()),
    onMutate: async (ids) => {
      await queryClient.cancelQueries({ queryKey: NOTIFICATIONS_KEY });
      return { undo: cacheRead(queryClient, ids ?? null) };
    },
    onError: (_error, _ids, context) => context?.undo(),
    onSettled: () => queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY }),
  });
};
