// The API's device endpoints (Laravel: routes/Notification/Shared.php, see
// docs/notifications.md in the API repo), as a token sync adapter.
//
//   POST teacher/devices             register or refresh this phone's token
//   POST teacher/devices/unregister  stop sending to it (on sign-out)
//
// `http` is the app's signed-in API client (axios/authAxios.js).

export const DEVICE_PATHS = {
  register: "teacher/devices",
  unregister: "teacher/devices/unregister",
};

// Sign-out must not wait long on a slow network.
const UNREGISTER_TIMEOUT_MS = 5000;

export function createDeviceApiAdapter(http) {
  return {
    register: (registration) => http.post(DEVICE_PATHS.register, registration),
    unregister: ({ token, device_id }) =>
      http.post(DEVICE_PATHS.unregister, { token, device_id }, { timeout: UNREGISTER_TIMEOUT_MS }),
  };
}
