import assert from "node:assert/strict";
import { test } from "node:test";
import { createUploads } from "./materialUploads.mjs";

const refused = (status, message) => Object.assign(new Error(message), { response: { status, data: { message, errors: { description: `Text of ${message}` } } } });
const offline = () => new Error("Network Error");
const FILE = { name: "a.pdf", size: 10, uri: "file:///a" };

/** An app with an API and storage that answer from lists; an Error is thrown, a function called. */
function setUp({ start = [], sends = [], complete = [] } = {}) {
  const calls = [];
  const states = [];
  const next = async (list, usual, ...args) => {
    const answer = list.length ? list.shift() : usual;
    const value = typeof answer === "function" ? await answer(...args) : answer;
    if (value instanceof Error) throw value;
    return value;
  };
  let id = 0;
  const uploads = createUploads({
    api: {
      start: (u) => (calls.push(["start", u.clientId]), next(start, { id: "up-1", target: { url: "u" }, material: null }, u)),
      complete: (key) => (calls.push(["complete", key]), next(complete, { id: "mat-1" })),
      cancel: async (key) => void calls.push(["cancel", key]),
    },
    send: (file, target, options) => (calls.push(["send"]), next(sends, 200, options)),
    newId: () => `id-${++id}`,
    messageOf: (e) => e.response?.data.errors.description ?? "No connection",
    discard: () => calls.push(["discard"]),
    onCompleted: (u, m) => calls.push(["completed", m.id]),
    wait: async () => {},
  });
  uploads.subscribe(() => {
    const u = uploads.all()[0];
    if (u && states.at(-1) !== u.status) states.push(u.status);
  });
  const add = () => uploads.add({ courseId: "c", file: FILE, title: "A", publish: true });
  return { uploads, calls, states, add, names: () => calls.map((c) => c[0]).join(" ") };
}

test("a file is only added once the API has said so", async () => {
  const t = setUp({ sends: [({ onProgress }) => (onProgress(0.256), onProgress(0.257), onProgress(0.1), 200)], complete: [() => (assert.equal(t.uploads.all()[0].status, "verifying"), { id: "mat-1" })] });
  const seen = [];
  t.uploads.subscribe(() => seen.push(t.uploads.all()[0].progress));
  await t.add();
  assert.deepEqual(t.states, ["preparing", "uploading", "verifying", "completed"]);
  assert.deepEqual([...new Set(seen)], [0, 0.25, 1]); // never backwards
  assert.equal(t.names(), "start send complete discard completed");
});

test("a lost connection can be tried again as the same upload", async () => {
  const t = setUp({ sends: [offline()] });
  await t.add();
  let [u] = t.uploads.all();
  assert.deepEqual([u.status, u.canRetry, u.error], ["failed", true, "No connection"]);
  await t.uploads.retry(u.key);
  assert.equal(t.uploads.all()[0].status, "completed");
  const ids = t.calls.filter((c) => c[0] === "start").map((c) => c[1]);
  assert.equal(ids[0], ids[1]);
  // A finished one isn't sent again.
  assert.equal(t.uploads.retry(u.key), undefined);
});

test("a check whose answer was lost is asked again, without sending the file again", async () => {
  const t = setUp({ complete: [offline(), refused(409, "UPLOAD_BEING_CHECKED"), refused(503, "x")] });
  await t.add();
  assert.equal(t.names(), "start send complete complete complete complete discard completed");

  const later = setUp({ complete: Array.from({ length: 5 }, offline) });
  await later.add();
  const [u] = later.uploads.all();
  assert.deepEqual([u.status, u.canRetry], ["failed", true]);
  later.calls.length = 0;
  await later.uploads.retry(u.key);
  assert.equal(later.names(), "complete discard completed");
});

test("a link that ran out, or a file that never arrived, is sent once more", async () => {
  const t = setUp({ sends: [403] });
  await t.add();
  assert.equal(t.names(), "start send start send complete discard completed");
  const lost = setUp({ complete: [refused(409, "FILE_NOT_RECEIVED")] });
  await lost.add();
  assert.equal(lost.names(), "start send complete start send complete discard completed");
  const never = setUp({ sends: [403, 403] });
  await never.add();
  assert.deepEqual([never.uploads.all()[0].status, never.uploads.all()[0].error], ["failed", "The file could not be sent. Please try again."]);
});

test("an upload the API closed starts over under a new id", async () => {
  const t = setUp({ start: [refused(410, "UPLOAD_CLOSED")] });
  await t.add();
  const ids = t.calls.filter((c) => c[0] === "start").map((c) => c[1]);
  assert.equal(new Set(ids).size, 2);
  assert.equal(t.uploads.all()[0].status, "completed");
  const twice = setUp({ start: [refused(410, "UPLOAD_CLOSED"), refused(410, "UPLOAD_CLOSED")] });
  await twice.add();
  assert.equal(twice.uploads.all()[0].status, "failed");
});

test("a refused file says why, and isn't tried again", async () => {
  const t = setUp({ complete: [refused(422, "FILE_CONTENT_MISMATCH")] });
  await t.add();
  const [u] = t.uploads.all();
  assert.deepEqual([u.status, u.canRetry, u.error], ["failed", false, "Text of FILE_CONTENT_MISMATCH"]);
  t.uploads.dismiss(u.key);
  assert.deepEqual(t.uploads.all(), []);
  assert.equal(t.names(), "start send complete discard cancel");
});

test("an upload that was already finished isn't sent again", async () => {
  const t = setUp({ start: [{ id: "up-1", target: null, material: { id: "mat-1" } }] });
  await t.add();
  assert.equal(t.names(), "start discard completed");
});

test("cancelling stops the sending and nothing comes after it", async () => {
  const t = setUp({ sends: [({ signal }) => new Promise((_, reject) => signal.addEventListener("abort", () => reject(new Error("Aborted"))))] });
  const run = t.add();
  await new Promise((r) => setImmediate(r));
  assert.equal(t.uploads.all()[0].status, "uploading");
  t.uploads.dismiss(t.uploads.all()[0].key);
  await run;
  assert.deepEqual(t.uploads.all(), []);
  assert.equal(t.names(), "start send discard cancel");
});

test("cancelling before the API answered also cancels there", async () => {
  let answer;
  const t = setUp({ start: [() => new Promise((r) => (answer = r))] });
  const run = t.add();
  t.uploads.dismiss(t.uploads.all()[0].key);
  answer({ id: "up-9", target: {}, material: null });
  await run;
  assert.equal(t.names(), "start discard cancel");
  assert.deepEqual(t.calls.at(-1), ["cancel", "up-9"]);
});

test("an upload being checked can't be cancelled; signing out stops them all", async () => {
  let answer;
  const t = setUp({ complete: [() => new Promise((r) => (answer = r))] });
  const run = t.add();
  await new Promise((r) => setImmediate(r));
  t.uploads.dismiss(t.uploads.all()[0].key);
  assert.equal(t.uploads.all()[0].status, "verifying");
  t.uploads.clear();
  answer({ id: "mat-1" });
  await run;
  assert.deepEqual(t.uploads.all(), []);
});

test("several files go at once, each with its own progress", async () => {
  const t = setUp({ sends: [offline(), 200] });
  await Promise.all([t.add(), t.add()]);
  assert.deepEqual(t.uploads.all().map((u) => u.status).sort(), ["completed", "failed"]);
});
