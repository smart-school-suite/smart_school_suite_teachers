import { Stack } from "expo-router";

export default function SettingLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="account/ChangePassword" />
      <Stack.Screen name="account/Notifications" />
    </Stack>
  );
}
