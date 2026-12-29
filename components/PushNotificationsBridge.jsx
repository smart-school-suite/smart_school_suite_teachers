import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQueryClient } from "@tanstack/react-query";
import { useRootNavigationState, useRouter } from "expo-router";
import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import { useDispatch, useSelector } from "react-redux";
import authAxios from "../axios/authAxios";
import { destinationReached, notificationOpened, pushStateChanged } from "../features/slices/notificationSlice";
import { useMarkNotificationsRead } from "../hooks/api/notification/useMarkNotificationsRead";
import {
  createDeviceApiAdapter,
  getPushState,
  pushStatus,
  registerForPushNotifications,
  setPushTokenOwner,
  setPushTokenSyncAdapter,
  startPushNotifications,
  startRealtimeNotifications,
  subscribePushState,
  unregisterPushNotifications,
} from "../services/push";
import { NOTIFICATIONS_KEY, cacheIncoming, queriesToRefresh } from "../utils/notificationCache";

setPushTokenSyncAdapter(createDeviceApiAdapter(authAxios));

const ASKED_KEY = "push.askedOnThisPhone";
// The API saves, broadcasts and pushes a notification in separate jobs, so the
// live copy can be here before the saved one can be fetched. The wait also
// turns a burst of notifications into one refetch.
const REFETCH_DELAY_MS = 2000;
// Lets Home appear before the first sign-in's question about notifications.
const ASK_DELAY_MS = 1500;

/**
 * Connects notifications (services/push) to the rest of the app: the session,
 * the loaded data and navigation. Renders nothing.
 */
export default function PushNotificationsBridge() {
  const router = useRouter();
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const navigationReady = Boolean(useRootNavigationState()?.key);
  const teacherId = useSelector((state) => (state.auth.isAuthenticated ? (state.auth.user?.id ?? null) : null));
  const destination = useSelector((state) => state.notification.destination);
  const status = pushStatus(useSelector((state) => state.notification.push));
  const { mutate: markRead } = useMarkNotificationsRead();

  useEffect(() => {
    const publish = (state) => dispatch(pushStateChanged(state));
    publish(getPushState());
    return subscribePushState(publish);
  }, [dispatch]);

  // Read when a tap is handled, which may be long after this rendered.
  const signedIn = useRef(false);
  const readAfterSignIn = useRef(null);

  // Incoming notifications and taps, for as long as the app runs.
  useEffect(() => {
    let timer = null;
    const stale = new Map();
    const refetch = () => {
      timer = null;
      const keys = [...stale.values()];
      stale.clear();
      keys.forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
    };
    const stop = startPushNotifications({
      onReceive: (notification, { duplicate }) => {
        if (duplicate) return;
        if (notification.displayable) cacheIncoming(queryClient, notification);
        [NOTIFICATIONS_KEY, ...queriesToRefresh(notification)].forEach((key) => stale.set(key.join("/"), key));
        if (!timer) timer = setTimeout(refetch, REFETCH_DELAY_MS);
      },
      onOpen: (notification) => {
        dispatch(notificationOpened(notification.route));
        if (!notification.id) return;
        // Opening it is reading it.
        if (signedIn.current) markRead([notification.id]);
        else readAfterSignIn.current = notification.id;
      },
    });
    return () => {
      stop();
      if (timer) clearTimeout(timer);
    };
  }, [dispatch, queryClient, markRead]);

  // Signed in (or a saved session restored): register this phone for this
  // teacher. Signed out, for whatever reason: undo it. Registering while
  // signed out only finishes a sign-out that happened offline.
  const previousTeacher = useRef(null);
  useEffect(() => {
    signedIn.current = teacherId !== null;
    if (teacherId === null && previousTeacher.current !== null) {
      unregisterPushNotifications().catch(() => {});
    } else {
      setPushTokenOwner(teacherId);
      registerForPushNotifications().catch(() => {});
    }
    previousTeacher.current = teacherId;
    if (teacherId !== null && readAfterSignIn.current) {
      markRead([readAfterSignIn.current]);
      readAfterSignIn.current = null;
    }
  }, [teacherId, markRead]);

  // Back in the foreground: the permission may have changed in the phone's
  // settings, and notifications may have arrived meanwhile.
  useEffect(() => {
    if (teacherId === null) return undefined;
    let last = AppState.currentState;
    const subscription = AppState.addEventListener("change", (next) => {
      const returned = next === "active" && last === "background";
      if (next !== "inactive") last = next;
      if (!returned) return;
      registerForPushNotifications().catch(() => {});
      queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
    });
    return () => subscription.remove();
  }, [teacherId, queryClient]);

  // Live notifications while the app is open. Another teacher, or signing
  // out, closes the connection.
  useEffect(() => {
    if (teacherId === null) return undefined;
    return startRealtimeNotifications({
      http: authAxios,
      teacherId,
      onResync: () => queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY }),
    });
  }, [teacherId, queryClient]);

  // A tapped notification's screen, once it can be shown. After this commit:
  // on sign-in AppContent first goes to Home, and the screen opens on top.
  useEffect(() => {
    if (!destination || !navigationReady || teacherId === null) return undefined;
    const timer = setTimeout(() => {
      dispatch(destinationReached());
      router.push(destination);
    }, 0);
    return () => clearTimeout(timer);
  }, [destination, navigationReady, teacherId, dispatch, router]);

  // Explain notifications once, on a phone that has not been asked yet, and
  // not on top of a notification being opened. Later it is in Settings.
  useEffect(() => {
    if (teacherId === null || status !== "ask" || destination) return undefined;
    const timer = setTimeout(async () => {
      try {
        if (await AsyncStorage.getItem(ASKED_KEY)) return;
        await AsyncStorage.setItem(ASKED_KEY, "1");
        SheetManager.show("phone-notifications-sheet");
      } catch {
        // Asked another time.
      }
    }, ASK_DELAY_MS);
    return () => clearTimeout(timer);
  }, [teacherId, status, destination]);

  return null;
}
