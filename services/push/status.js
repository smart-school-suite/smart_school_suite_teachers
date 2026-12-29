/**
 * What the state in pushService.js means for the teacher:
 *   "on"           allowed, and the school's server knows this phone
 *   "ask"          not asked yet
 *   "off"          turned off in the phone's settings
 *   "disconnected" allowed, but the server could not be told about this phone
 *   "unavailable"  this build or phone can't receive any (Expo Go, web)
 *   "checking"
 */
export function pushStatus({ permission, canAskAgain, registered, problem }) {
  if (problem === "no-firebase" || permission === "unavailable") return "unavailable";
  if (permission === "unknown") return "checking";
  if (permission !== "granted" && permission !== "provisional") return canAskAgain ? "ask" : "off";
  if (problem) return "disconnected";
  return registered ? "on" : "checking";
}

