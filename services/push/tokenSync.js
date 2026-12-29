// The phone's FCM token and the one place that hands it to the API.
//
// The token can be used to reach this phone, so it is kept in the secure
// store (Keychain / Keystore) like the session, under its own keys: signing
// out clears the session first and this still has to know what to undo.

import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import * as Device from "expo-device";
import { Platform } from "react-native";
import { secureStorage } from "../../utils/securesStore";

const KEYS = {
  token: "push.fcmToken",
  deviceId: "push.deviceId",
  synced: "push.syncedRegistration",
};
// Not a secret, and read in the background, where the secure store may be locked.
const DELETION_PENDING = "push.deletionPending";

let adapter = null;
let owner = null;

/**
 * How the token reaches the server: { register(registration),
 * unregister({ token, device_id }) }, each returning a promise.
 */
export function setPushTokenSyncAdapter(next) {
  adapter = next && typeof next.register === "function" ? next : null;
}

/**
 * The signed-in teacher's id, or null. Nothing is sent without one, and a
 * token sent for one teacher is sent again when another signs in.
 */
export function setPushTokenOwner(next) {
  owner = next === null || next === undefined || next === "" ? null : String(next);
}
export const getPushTokenOwner = () => owner;

// A random id per installation, so the server replaces this phone's token
// when it changes instead of adding another device.
async function getDeviceId() {
  let id = await secureStorage.getItem(KEYS.deviceId);
  if (!id) {
    const rand = () => Math.random().toString(16).slice(2, 10);
    id = `${Platform.OS}-${Date.now().toString(16)}-${rand()}${rand()}`;
    await secureStorage.setItem(KEYS.deviceId, id);
  }
  return id;
}

/** What POST teacher/devices takes (RegisterPushDeviceRequest in the API). */
export async function buildDeviceRegistration(token) {
  return {
    token,
    provider: "fcm",
    platform: Platform.OS,
    device_id: await getDeviceId(),
    device_name: Device.deviceName ?? null,
    device_model: Device.modelName ?? null,
    os_version: Device.osVersion ?? null,
    app_version: Constants.expoConfig?.version ?? null,
    app_build: Constants.nativeBuildVersion ?? null,
  };
}

export const getStoredToken = () => secureStorage.getItem(KEYS.token);
export const storeToken = (token) =>
  token ? secureStorage.setItem(KEYS.token, token) : secureStorage.removeItem(KEYS.token);

// The server may drop a device (FCM called its token invalid, a restored
// database...) without the app knowing, so it is sent again at least daily.
export const RESYNC_AFTER_MS = 24 * 60 * 60 * 1000;

const readSynced = async () => {
  try {
    return JSON.parse((await secureStorage.getItem(KEYS.synced)) ?? "null");
  } catch {
    return null;
  }
};

/**
 * Sends the token when it is new, refreshed, for another teacher or app
 * version, or was last sent more than RESYNC_AFTER_MS ago (`force` always
 * sends it). The server updates the same row, so sending twice is harmless.
 *
 * @returns {Promise<{ ok: boolean, sent: boolean, error?: any }>} ok: the server has it.
 */
export async function syncToken(token, { force = false, now = Date.now() } = {}) {
  const sendFor = owner;
  if (!token || !adapter || !sendFor) return { ok: false, sent: false };
  try {
    const registration = await buildDeviceRegistration(token);
    const { app_version, app_build, device_id } = registration;
    const fingerprint = JSON.stringify([token, app_version, app_build, sendFor]);
    const last = await readSynced();
    const age = now - (last?.at ?? 0);
    if (!force && last?.fingerprint === fingerprint && age >= 0 && age < RESYNC_AFTER_MS) return { ok: true, sent: false };
    await adapter.register(registration);
    await secureStorage.setItem(KEYS.synced, JSON.stringify({ fingerprint, token, device_id, at: now }));
    return { ok: true, sent: true };
  } catch (error) {
    return { ok: false, sent: false, error };
  }
}

/** Forgets that the server has the token and, if asked, tells the server to drop it. */
export async function unsyncToken({ tellServer }) {
  const last = await readSynced();
  await secureStorage.removeItem(KEYS.synced);
  if (tellServer && last?.token) await adapter?.unregister?.({ token: last.token, device_id: last.device_id });
}

// Signing out deletes the FCM token, which needs a connection. Until that has
// worked this stays set, so it is tried again and nothing is shown meanwhile.
export const isTokenDeletionPending = async () =>
  (await AsyncStorage.getItem(DELETION_PENDING).catch(() => null)) === "1";
export const setTokenDeletionPending = (pending) =>
  (pending ? AsyncStorage.setItem(DELETION_PENDING, "1") : AsyncStorage.removeItem(DELETION_PENDING)).catch(() => {});
