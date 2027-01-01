import { useQueryClient } from "@tanstack/react-query";
import { useIsFocused } from "expo-router";
import { useCallback, useEffect, useRef } from "react";
import { AppState } from "react-native";
import { markNotificationsRead } from "../../../services/notification";
import { NOTIFICATIONS_KEY, cacheRead, unreadAmong } from "../../../utils/notificationCache";

// Notifications seen within this long go to the API in one request.
const BATCH_MS = 800;
// On screen this long is seen: a fling straight past it doesn't count. Timed
// here because the list's own minimumViewTime starts over whenever its data
// changes, which marking others read does, and then misses rows.
const SEEN_MS = 250;
const VIEWABILITY = { itemVisiblePercentThreshold: 50, minimumViewTime: 0 };

/**
 * List props that mark notifications read as they are scrolled into view: at
 * once in the list and on the bell, then on the API. Only while the teacher
 * is looking at the screen: one that arrives behind another screen waits
 * until they are back.
 */
export function useSeenNotifications() {
  const queryClient = useQueryClient();
  const focused = useIsFocused();
  const looking = useRef(focused);
  // Since when each row has been on screen: id -> ms.
  const onScreen = useRef(new Map());
  const look = useRef(null);
  const waiting = useRef([]);
  const timer = useRef(null);

  const send = useCallback(async () => {
    clearTimeout(timer.current);
    timer.current = null;
    const ids = waiting.current;
    waiting.current = [];
    if (!ids.length) return;
    await markNotificationsRead(ids).catch(() => {});
    // The API has the last word, also when it could not be told. While more
    // are waiting it would still call those unread; their own turn follows.
    if (!waiting.current.length) queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
  }, [queryClient]);

  const see = useCallback(() => {
    clearTimeout(look.current);
    if (!looking.current || AppState.currentState !== "active") return;
    const now = Date.now();
    const rows = [...onScreen.current];
    const next = Math.min(...rows.map(([, since]) => since + SEEN_MS).filter((at) => at > now));
    if (Number.isFinite(next)) look.current = setTimeout(see, next - now);

    const seen = rows.filter(([, since]) => since + SEEN_MS <= now).map(([id]) => id);
    const ids = unreadAmong(queryClient.getQueryData(NOTIFICATIONS_KEY), seen);
    if (!ids.length) return;
    // An answer already on its way would bring them back as unread.
    queryClient.cancelQueries({ queryKey: NOTIFICATIONS_KEY });
    cacheRead(queryClient, ids);
    waiting.current.push(...ids);
    timer.current ??= setTimeout(send, BATCH_MS);
  }, [queryClient, send]);

  useEffect(() => {
    looking.current = focused;
    see();
  }, [focused, see]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", see);
    return () => {
      subscription.remove();
      clearTimeout(look.current);
      // Leaving the screen sends what is still waiting.
      send();
    };
  }, [see, send]);

  // A list doesn't accept a new one of these while it is mounted.
  const onViewableItemsChanged = useRef(({ viewableItems }) => {
    const now = Date.now();
    const shown = viewableItems.filter(({ isViewable, item }) => isViewable && item?.id).map(({ item }) => item.id);
    onScreen.current = new Map(shown.map((id) => [id, onScreen.current.get(id) ?? now]));
    see();
  }).current;

  return { viewabilityConfig: VIEWABILITY, onViewableItemsChanged };
}
