// App entry. The FCM background handler has to be registered before the app
// registers its root component (Android runs it headless when a message
// arrives while the app is quit), so Expo Router is started after it.
import { registerBackgroundMessageHandler } from "./services/push/background";

registerBackgroundMessageHandler();

// A require, not an import: imports are hoisted and would run first.
require("expo-router/entry");
