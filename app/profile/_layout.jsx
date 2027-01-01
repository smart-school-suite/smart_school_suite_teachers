import { Stack } from "expo-router";
import { SCREEN_MOTION } from "../../constants/motion";

function ProfileLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* The photo viewer fades in on black, as in WhatsApp. */}
      <Stack.Screen name="Photo" options={{ ...SCREEN_MOTION, contentStyle: { backgroundColor: "#000000" } }} />
    </Stack>
  );
}
export default ProfileLayout;
