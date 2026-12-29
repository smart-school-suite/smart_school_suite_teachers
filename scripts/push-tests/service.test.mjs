import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
globalThis.__DEV__ = false;
const { h } = await import("./mocks/firebase.mjs");
const { l } = await import("./mocks/local.mjs");
const { s } = await import("./mocks/securesStore.mjs");
const asyncStorage = (await import("./mocks/asyncStorage.mjs")).default;
const svc = await import("./pushService.mjs");
const bg = await import("./background.mjs");
const sync = await import("./tokenSync.mjs");
const { createDeviceApiAdapter } = await import("./deviceApi.mjs");
bg.registerBackgroundMessageHandler(); // what index.js does at start-up
const tick = () => new Promise((r) => setTimeout(r, 10));

const received = [];
const opened = [];
const stop = svc.startPushNotifications({
  onReceive: (n, meta) => received.push([n.key, n.source, meta.duplicate]),
  onOpen: (n) => opened.push([n.key, n.route]),
});

// The API: records requests; `fail` answers with an error instead.
const api = { calls: [], fail: null };
const http = {
  post: async (url, body, options) => {
    api.calls.push([url, body, options]);
    if (api.fail) throw api.fail;
  },
};
const urls = () => api.calls.map(([url, body]) => `${url} ${body.token}`);
const httpError = (status) => Object.assign(new Error(String(status)), { response: { status } });

beforeEach(async () => {
  sync.setPushTokenSyncAdapter(createDeviceApiAdapter(http));
  api.fail = null;
  h.offline = false;
  h.token = "tok-1";
  l.permission = "granted";
  await svc.unregisterPushNotifications();
  sync.setPushTokenOwner("tea-1");
  Object.assign(api, { calls: [] });
  h.deleted = 0;
  l.presented.length = received.length = opened.length = 0;
});

const fcm = (id, extra = {}) => ({ messageId: `0:${id}`, notification: { title: "Exam timetable", body: "Out" }, data: { notification_id: id, type: "exam_timetable_published", exam_id: "e1", ...extra } });

test("foreground: FCM and Ably copies show one banner, whichever is first", async () => {
  await h.onMessage(fcm("a"));
  assert.equal(await svc.receiveRealtimeNotification({ id: "a", title: "Exam timetable", body: "Out" }), false);
  await svc.receiveRealtimeNotification({ id: "b", title: "Exam timetable", body: "Out" });
  await h.onMessage(fcm("b"));
  await h.onMessage(fcm("b")); // redelivered
  assert.equal(l.presented.length, 2);
  assert.deepEqual(received.map(([k, src, dup]) => `${k} ${src} ${dup}`), ["n:a fcm false", "n:a realtime true", "n:b realtime false", "n:b fcm true", "n:b fcm true"]);
});

test("a silent message only refreshes data; its visible copy is still shown", async () => {
  await h.onMessage({ messageId: "0:s", data: { notification_id: "s" } });
  assert.equal(l.presented.length, 0);
  assert.equal(received.length, 1);
  await h.onMessage(fcm("s"));
  assert.equal(l.presented.length, 1);
});

test("background: the system shows it; a data-only one is shown by the app, once", async () => {
  await h.bg(fcm("c"));
  assert.equal(l.presented.length, 0);
  await svc.receiveRealtimeNotification({ id: "c", title: "Exam timetable", body: "Out" });
  assert.equal(l.presented.length, 0);
  const dataOnly = { messageId: "0:d", data: { notification_id: "d", title: "T", body: "B" } };
  await h.bg(dataOnly);
  await h.bg(dataOnly);
  assert.equal(l.presented.length, 1);
});

test("a tap reported by Firebase and expo-notifications opens once, and counts as shown", async () => {
  h.onOpened(fcm("t"));
  l.tap({ data: fcm("t").data, title: "Exam timetable", messageId: "0:t" });
  await tick();
  assert.deepEqual(opened, [["n:t", "/exam/exam-timetable/e1"]]);
  await svc.receiveRealtimeNotification({ id: "t", title: "Exam timetable", body: "Out" });
  assert.equal(l.presented.length, 0);
});

test("cold start: the tap that launched the app is opened, once", async () => {
  h.initial = fcm("cold");
  l.launch = { data: fcm("cold").data, title: "Exam timetable" };
  const got = [];
  const stopCold = svc.startPushNotifications({ onReceive() {}, onOpen: (n) => got.push(n.route) });
  await tick();
  assert.deepEqual(got, ["/exam/exam-timetable/e1"]);
  stopCold();
  h.initial = l.launch = null;
  // The one listening for the rest of these tests.
  svc.startPushNotifications({ onReceive() {}, onOpen() {} });
});

test("registers what the API expects, once, and again only when something changed", async () => {
  await svc.registerForPushNotifications();
  await svc.registerForPushNotifications();
  assert.deepEqual(urls(), ["teacher/devices tok-1"]);
  assert.deepEqual(Object.keys(api.calls[0][1]).sort(), ["app_build", "app_version", "device_id", "device_model", "device_name", "os_version", "platform", "provider", "token"]);
  assert.deepEqual([api.calls[0][1].provider, api.calls[0][1].platform], ["fcm", "android"]);
  assert.deepEqual([svc.getPushState().registered, svc.getPushState().problem], [true, null]);

  h.token = "tok-2"; // refreshed by Firebase
  h.onRefresh("tok-2");
  await tick();
  assert.equal(urls().at(-1), "teacher/devices tok-2");
  assert.equal(api.calls[0][1].device_id, api.calls[1][1].device_id, "the same phone");

  sync.setPushTokenOwner("tea-2");
  await svc.registerForPushNotifications();
  assert.equal(api.calls.length, 3, "sent for the next teacher");
  await svc.registerForPushNotifications({ force: true });
  assert.equal(api.calls.length, 4);
});

test("sent again after a day", async () => {
  assert.equal((await sync.syncToken("tok-x", { now: 1000 })).sent, true);
  assert.equal((await sync.syncToken("tok-x", { now: 2000 })).sent, false);
  assert.equal((await sync.syncToken("tok-x", { now: 1000 + sync.RESYNC_AFTER_MS })).sent, true);
});

test("two registrations at the same time send one request", async () => {
  await Promise.all([svc.registerForPushNotifications(), svc.registerForPushNotifications(), svc.askForPushPermission()]);
  assert.equal(api.calls.length, 1);
});

test("nothing is asked for on its own, and denied permission is reported but still registers", async () => {
  l.requested = 0;
  l.permission = "denied";
  await svc.registerForPushNotifications();
  assert.equal(l.requested, 0);
  assert.equal(svc.getPushState().permission, "denied");
  assert.equal(api.calls.length, 1);
});

test("a failed registration is retried with growing waits; a refused one is not", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const settle = async () => { for (let i = 0; i < 60; i += 1) await Promise.resolve(); };
  api.fail = new Error("Network Error");
  await svc.registerForPushNotifications();
  assert.equal(svc.getPushState().problem, "not-registered");
  t.mock.timers.tick(svc.RETRY_DELAYS_MS[0]);
  await settle();
  assert.equal(api.calls.length, 2);
  api.fail = null;
  t.mock.timers.tick(svc.RETRY_DELAYS_MS[1]);
  await settle();
  assert.equal(api.calls.length, 3);
  assert.equal(svc.getPushState().problem, null);
  t.mock.timers.tick(svc.RETRY_DELAYS_MS[2]);
  await settle();
  assert.equal(api.calls.length, 3, "stops once it worked");

  api.fail = httpError(422);
  await svc.registerForPushNotifications({ force: true });
  t.mock.timers.tick(svc.RETRY_DELAYS_MS[0]);
  await settle();
  assert.equal(api.calls.length, 4);
});

test("sign-out: the API is told once while signed in, then the token is deleted", async () => {
  await svc.registerForPushNotifications();
  await svc.forgetDeviceOnServer();
  await svc.registerForPushNotifications(); // the app comes back to the foreground meanwhile
  await svc.unregisterPushNotifications();
  assert.deepEqual(urls(), ["teacher/devices tok-1", "teacher/devices/unregister tok-1"]);
  assert.equal(api.calls[1][1].device_id, api.calls[0][1].device_id);
  assert.equal(h.deleted, 1);
  assert.equal(await sync.getStoredToken(), null);
});

test("sign-out waits for a registration on its way, so it can't undo it", async () => {
  let release;
  const order = [];
  sync.setPushTokenSyncAdapter({
    register: () => new Promise((resolve) => { release = () => { order.push("registered"); resolve(); }; }),
    unregister: async () => order.push("unregistered"),
  });
  const registering = svc.registerForPushNotifications();
  await tick();
  const leaving = svc.forgetDeviceOnServer();
  release();
  await Promise.all([registering, leaving]);
  assert.deepEqual(order, ["registered", "unregistered"]);
});

test("an expired session signs out without calling the API", async () => {
  await svc.registerForPushNotifications();
  await svc.unregisterPushNotifications();
  assert.deepEqual(urls(), ["teacher/devices tok-1"]);
  assert.equal(h.deleted, 1);
});

test("signed out offline: nothing is shown, and the token is deleted at the next chance", async () => {
  await svc.registerForPushNotifications();
  h.offline = true;
  api.fail = new Error("Network Error");
  await svc.forgetDeviceOnServer();
  await svc.unregisterPushNotifications();
  assert.equal(h.deleted, 0);
  await h.bg({ messageId: "0:z", data: { notification_id: "z", title: "Private", body: "x" } });
  await h.onMessage(fcm("late"));
  assert.equal(l.presented.length, 0);
  h.offline = false;
  await svc.registerForPushNotifications(); // the next start-up, signed out
  assert.equal(h.deleted, 1);
  assert.equal(await sync.isTokenDeletionPending(), false);
});

test("the token is only kept in the secure store", async () => {
  await svc.registerForPushNotifications();
  assert.ok([...s.m.values()].some((v) => v.includes("tok-1")));
  assert.ok(![...asyncStorage._m.values()].some((v) => v.includes("tok-1")));
});

test("stopping removes the listeners", () => {
  stop();
  svc.startPushNotifications({ onReceive() {}, onOpen() {} })();
  assert.equal(h.onMessage, null);
  assert.equal(l.tap, null);
});
