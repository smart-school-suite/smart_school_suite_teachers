import test from "node:test";
import assert from "node:assert/strict";
import { addToList, cacheIncoming, cacheRead, markListRead, NOTIFICATIONS_KEY, queriesToRefresh, UNREAD_COUNT_KEY, unreadAmong } from "./notificationCache.mjs";

const body = (unread, read = []) => ({ status: "success", data: { unread: unread.map((id) => ({ id })), read: read.map((id) => ({ id, read_at: "x" })) } });
const ids = (rows) => rows.map((r) => r.id);
const n = (id, extra = {}) => ({ id, title: "Title", body: "plain", type: "timetable_updated", data: { body: "**rich**" }, ...extra });

/** The two methods of a QueryClient used here. */
const client = (list, count) => {
  const m = new Map([[NOTIFICATIONS_KEY.join(), list], [UNREAD_COUNT_KEY.join(), count]]);
  return {
    getQueryData: (k) => m.get(k.join()),
    setQueryData: (k, v) => {
      const next = typeof v === "function" ? v(m.get(k.join())) : v;
      if (next !== undefined) m.set(k.join(), next);
    },
  };
};
const state = (c) => [c.getQueryData(NOTIFICATIONS_KEY)?.data && ids(c.getQueryData(NOTIFICATIONS_KEY).data.unread), c.getQueryData(UNREAD_COUNT_KEY)];

test("a new notification goes on top, in the API's shape, once", () => {
  const next = addToList(body(["1"], ["0"]), n("2"), new Date("2026-01-01T10:00:00Z"));
  assert.deepEqual(ids(next.data.unread), ["2", "1"]);
  assert.deepEqual(next.data.unread[0], { id: "2", type: "", data: { body: "**rich**", type: "timetable_updated", title: "Title" }, read_at: null, created_at: "2026-01-01T10:00:00.000Z" });
  assert.equal(addToList(next, n("2")), next);
  assert.equal(addToList(next, n("0")), next, "already read elsewhere");
  assert.equal(addToList(undefined, n("2")), undefined);
});

test("reading some or all", () => {
  const some = markListRead(body(["1", "2"], ["0"]), ["2"]);
  assert.deepEqual([ids(some.data.unread), ids(some.data.read)], [["1"], ["2", "0"]]);
  assert.ok(some.data.read[0].read_at);
  assert.deepEqual(ids(markListRead(some).data.unread), []);
});

test("only unread ones are left to mark", () => {
  assert.deepEqual(unreadAmong(body(["1", "2"], ["0"]), ["0", "2", "gone"]), ["2"]);
  assert.deepEqual(unreadAmong(undefined, ["1"]), []);
});

test("the count follows the list", () => {
  const c = client(body(["1"]), 1);
  cacheIncoming(c, n("2"));
  assert.deepEqual(state(c), [["2", "1"], 2]);
  cacheIncoming(c, n("2"));
  assert.deepEqual(state(c), [["2", "1"], 2]);
  const undo = cacheRead(c, ["2", "gone"]);
  assert.deepEqual(state(c), [["1"], 1]);
  undo();
  assert.deepEqual(state(c), [["2", "1"], 2]);
  cacheRead(c);
  assert.deepEqual(state(c), [[], 0]);
});

test("the count alone, before the list was ever opened", () => {
  const c = client(undefined, 0);
  cacheIncoming(c, n("1"));
  assert.deepEqual(state(c), [undefined, 1]);
  cacheRead(c, ["1"]);
  cacheRead(c, ["1"]);
  assert.deepEqual(state(c), [undefined, 0]);
});

test("what each type makes stale", () => {
  const keys = (type) => queriesToRefresh({ type }).map((k) => k[0]);
  assert.deepEqual(keys("exam_timetable_published"), ["exams", "exam-timetable", "semesters", "preferred-times"]);
  assert.deepEqual(keys("timetable_updated"), ["timetable", "semesters", "preferred-times"]);
  assert.deepEqual(keys("specialty_assigned"), ["courses", "teacher-schools"]);
  assert.deepEqual(keys("school_events"), ["events"]);
  assert.deepEqual(keys("test"), []);
});
