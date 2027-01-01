import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import PushNotificationsBridge from "../components/PushNotificationsBridge";
import { SCREEN_MOTION } from "../constants/motion";
import { useCompletedUploads } from "../hooks/api/material/useMaterials";

const AppContent = () => {
  const router = useRouter();
  useCompletedUploads();
  const isAuthenticated = useSelector((state) => Boolean(state.auth?.isAuthenticated));

  // When the teacher signs in, always land on the Home tab. Only reacts to
  // the signed-out -> signed-in change, so a cold start with a saved session
  // (or a deep link) still opens where it was asked to.
  const wasAuthenticated = useRef(isAuthenticated);
  useEffect(() => {
    const justSignedIn = isAuthenticated && !wasAuthenticated.current;
    wasAuthenticated.current = isAuthenticated;
    if (justSignedIn) router.replace("/Home");
  }, [isAuthenticated, router]);

  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        {/* Signed-in screens: unreachable (even by deep link) when signed out;
            asking for one then opens Login. */}
        <Stack.Protected guard={isAuthenticated} redirectTo="/Login">
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="setting" />
          <Stack.Screen name="profile" />
          <Stack.Screen name="notification" />
          <Stack.Screen name="event/[eventId]" />
          <Stack.Screen name="preferred-times/[schoolSemesterId]" options={SCREEN_MOTION} />
          <Stack.Screen name="course-materials/[courseId]" options={SCREEN_MOTION} />
          <Stack.Screen name="exam-marks/[examId]" options={SCREEN_MOTION} />
          <Stack.Screen name="exam/exam-timetable" />
          <Stack.Screen name="exam/resit-timetable" />
        </Stack.Protected>
        {/* Sign-in screens: left automatically once the teacher is signed in.
            redirectTo matters on every cold start: the launcher opens the app
            at "/" (sssteachers:///), which is the onboarding screen in (auth).
            Without it expo-router fell back to "/(tabs)", which matches no
            route, and showed "Unmatched Route" to every signed-in teacher. */}
        <Stack.Protected guard={!isAuthenticated} redirectTo="/Home">
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
      </Stack>
      <PushNotificationsBridge />
      <StatusBar style="auto" />
    </>
  );
};
export default AppContent;
