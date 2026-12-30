import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_ROUTE, fromRealtimePayload, fromRemoteMessage, fromTappedData, notificationKey, routeForNotification as r, sanitizeRoute, toLocalData } from "./payload.mjs";
import { createDeduper } from "./dedupe.mjs";
import { pushStatus } from "./status.mjs";

const UUID = "9b2f0a4e-1111-4c3d-9e0f-123456789abc";

test("the FCM and Ably copies of one notification share a key and a screen", () => {
  // As the API sends them (PushMessageFactory; TeacherNewSemesterAvailable::toBroadcast has no type of its own).
  const fcm = fromRemoteMessage({
    messageId: "0:1",
    notification: { title: "Submit Preferred Teaching Time", body: "Submit it" },
    data: { notification_id: UUID, type: "availability_request", category: "teaching" },
  });
  const ably = fromRealtimePayload({ id: UUID, type: "App\\Notifications\\TeacherNewSemesterAvailable", title: "Preferred Teaching Time Needed", body: "Submit it" });
  assert.equal(fcm.key, `n:${UUID}`);
  assert.equal(ably.key, fcm.key);
  assert.deepEqual([fcm.route, ably.route], ["/Semester", "/Semester"]);
  assert.equal(ably.type, null);
});

test("every type the API sends to teachers opens a screen that exists", () => {
  assert.equal(r({ type: "availability_request" }), "/Semester");
  assert.equal(r({ type: "availability_submitted" }), "/Semester");
  assert.equal(r({ type: "specialty_assigned" }), "/Course");
  assert.equal(r({ laravel_type: "App\\Notifications\\SpecialtyAssignedToTeacher" }), "/Course");
  assert.equal(r({ type: "teacher_subscribed_notification", category: "account" }), DEFAULT_ROUTE);
  assert.equal(r({ laravel_type: "App\\Notifications\\ActivationCode\\Teacher\\TeacherRenewalReminderNotification" }), "/setting");
  assert.equal(r({ type: "test" }), DEFAULT_ROUTE);
  // Elections: the API's route is a students' screen, so the list opens.
  for (const type of ["election_voting_open", "election_application_open", "election_results_published", "election_winner", "candidacy_approved"]) {
    assert.equal(r({ type, route: "/election/ElectionVoting", election_id: "el-1" }), DEFAULT_ROUTE, type);
  }
});

test("school types open their item when the id is there", () => {
  assert.equal(r({ type: "exam_timetable_published", exam_id: "e1" }), "/exam/exam-timetable/e1");
  assert.equal(r({ type: "exam_timetable_published" }), "/Exam");
  assert.equal(r({ type: "resit_timetable_updated", resit_exam_id: "r1" }), "/exam/resit-timetable/r1");
  assert.equal(r({ type: "exam_results_available", exam_id: "e1" }), "/Exam");
  assert.equal(r({ type: "timetable_updated" }), "/Schedule");
  assert.equal(r({ type: "new_semester_available" }), "/Semester");
  assert.equal(r({ type: "school_events", event_id: "ev-1" }), "/event/ev-1");
  assert.equal(r({ type: "school_events", event_id: "../../x" }), DEFAULT_ROUTE);
  assert.equal(r({ type: "scheduled_announcement" }), DEFAULT_ROUTE);
});

test("the API's own routes for teacher notifications are followed", () => {
  // As App\\Services\\Notification\\TeacherNotifier sends them.
  for (const [type, route] of [
    ["course_assigned", "/Course"],
    ["course_removed", "/Course"],
    ["specialty_removed", "/Course"],
    ["timetable_updated", "/Schedule"],
    ["exam_timetable_updated", "/exam/exam-timetable/e1"],
    ["availability_request", "/preferred-times/sem-1"],
    ["semester_updated", "/Semester"],
    ["branch_left", "/setting"],
    ["account_deactivated", "/setting"],
    ["school_event_cancelled", DEFAULT_ROUTE],
  ]) {
    assert.equal(r({ type, route, school_branch_id: "b-1" }), route, type);
  }
});

test("missing, unknown or hostile payloads open the list", () => {
  assert.equal(r(), DEFAULT_ROUTE);
  assert.equal(r({ type: "something_new" }), DEFAULT_ROUTE);
  for (const bad of ["https://evil.example", "//evil.example", "/Login", "/setting/../Login", "/event/", "/Home?x=1", "/setting/finances/Transaction", "javascript:alert(1)"]) {
    assert.equal(sanitizeRoute(bad), null, bad);
  }
  assert.equal(sanitizeRoute("sssteachers://event/ev-1"), "/event/ev-1");
  assert.equal(sanitizeRoute("/preferred-times/sem-1"), "/preferred-times/sem-1");
  for (const bad of [null, undefined, {}, { data: null }, { data: "x" }]) assert.equal(fromRemoteMessage(bad).displayable, false);
  assert.equal(fromRealtimePayload(null).displayable, false);
});

test("text: bold markers are dropped, and silent messages show nothing", () => {
  assert.equal(fromRealtimePayload({ id: "1", title: "A", body: "The **CA** exam" }).body, "The CA exam");
  assert.equal(fromRemoteMessage({ data: { type: "sync" } }).displayable, false);
  assert.equal(fromRemoteMessage({ data: { title: "x", silent: "true" } }).displayable, false);
  assert.equal(notificationKey({ title: " Hi ", body: "There" }), "c:hi|there");
  assert.equal(fromRemoteMessage({ messageId: "m-1", data: { title: "Hi" } }).key, "m:m-1");
});

test("a tap on the app's own copy keeps its key and screen", () => {
  const n = fromRealtimePayload({ id: UUID, title: "Event", body: "x", type: "school_events", event_id: "ev-1" });
  const tapped = fromTappedData(toLocalData(n), { title: "Event", body: "x" });
  assert.deepEqual([tapped.key, tapped.route, tapped.id], [n.key, "/event/ev-1", UUID]);
});

test("duplicates are remembered across restarts, text-only ones briefly", async () => {
  const m = new Map();
  const storage = { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => void m.set(k, v) };
  let t = 1000;
  const d = createDeduper({ storage, now: () => t });
  assert.equal(await d.claim("n:1"), true);
  assert.equal(await d.claim("c:hi|x"), true);
  const restarted = createDeduper({ storage, now: () => t });
  assert.equal(await restarted.claim("n:1"), false);
  t += 3 * 60 * 1000;
  assert.equal(await restarted.claim("c:hi|x"), true);
  assert.equal(await restarted.claim("n:1"), false);
});

test("what the teacher is told about this phone", () => {
  const base = { permission: "granted", canAskAgain: false, registered: true, problem: null };
  assert.equal(pushStatus(base), "on");
  assert.equal(pushStatus({ ...base, permission: "provisional" }), "on");
  assert.equal(pushStatus({ ...base, permission: "undetermined", canAskAgain: true }), "ask");
  assert.equal(pushStatus({ ...base, permission: "denied" }), "off");
  assert.equal(pushStatus({ ...base, registered: false, problem: "not-registered" }), "disconnected");
  assert.equal(pushStatus({ ...base, permission: "denied", canAskAgain: true }), "ask", "Android 13 says denied before it was ever asked");
  assert.equal(pushStatus({ ...base, problem: "no-firebase" }), "app-open-only");
  assert.equal(pushStatus({ ...base, permission: "undetermined", canAskAgain: true, problem: "no-firebase" }), "ask", "a build without Firebase asks too");
  assert.equal(pushStatus({ ...base, permission: "unavailable", problem: "no-firebase" }), "unavailable");
  assert.equal(pushStatus({ ...base, registered: null }), "checking");
});
