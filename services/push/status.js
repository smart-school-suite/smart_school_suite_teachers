/**
 * What the state in pushService.js means for the teacher:
 *   "on"           allowed, and the school's server knows this phone
 *   "ask"          not asked yet
 *   "off"          turned off in the phone's settings
 *   "disconnected" allowed, but the server could not be told about this phone
 *   "app-open-only" allowed, but this build has no Firebase (Expo Go): only
 *                  live notifications, while the app is open
 *   "unavailable"  can't show any (web)
 *   "checking"
 */
export function pushStatus({ permission, canAskAgain, registered, problem }) {
  if (permission === "unavailable") return "unavailable";
  if (permission === "unknown") return "checking";
  if (permission !== "granted" && permission !== "provisional") return canAskAgain ? "ask" : "off";
  if (problem === "no-firebase") return "app-open-only";
  if (problem) return "disconnected";
  return registered ? "on" : "checking";
}

