import assert from "node:assert/strict";
import { test } from "node:test";
import { classChoices, EVERYTHING, filterCount, missingIn, oneSemester, rowsIn, scheduleIn, schoolChoices, searchGroups, semesterChoices, semesterOn, settle, toRows } from "./scheduleScope.mjs";

const A = { id: "a", name: "School A", abbreviation: "A" };
const B = { id: "b", name: "School B", abbreviation: "B" };
const row = (id, specialty, semester_key, status, start_date, end_date, school_branch = A, extra = {}) => ({
  id, specialty_id: specialty, specialty_name: specialty, level_name: "Level 100", semester_key, school_year: semester_key.slice(0, 2),
  semester_name: semester_key.endsWith("1") ? "first semester" : "second semester", status, start_date, end_date, timetable_published: true, school_branch, ...extra,
});
const lesson = (id, semester_key, classes, school_branch = A) => ({ id, semester_key, school_branch, classes: classes.map((specialty_id) => ({ specialty_id })) });
const data = {
  classes: [
    row("1", "swe", "26|1", "ongoing", "2026-10-05", "2027-01-29"),
    row("2", "net", "26|1", "ongoing", "2026-10-05", "2027-01-29"),
    row("3", "swe", "26|2", "upcoming", "2027-02-15", "2027-06-11", A, { timetable_published: false }),
    row("4", "swe", "25|1", "finished", "2025-10-06", "2026-01-30"),
    row("5", "old", "25|1", "finished", "2025-10-06", "2026-01-30"),
    row("6", "nur", "26|1", "ongoing", "2026-10-19", "2027-02-12", B),
  ],
  timetable: [
    { day: "monday", slots: [lesson("joint", "26|1", ["swe", "net"]), lesson("nursing", "26|1", ["nur"], B)] },
    { day: "tuesday", slots: [lesson("last-year", "25|1", ["swe"])] },
  ],
  papers: [
    { id: "p1", date: "2027-02-20", semester_key: "26|1", semester_name: "first semester", school_branch: B, classes: [{ specialty_id: "nur" }] },
    { id: "resit", date: "2026-12-01", semester_key: "25|1", semester_name: "first semester", school_branch: A, classes: [{ specialty_id: "swe" }] },
  ],
};
const rows = toRows(data);
const at = (scope) => scheduleIn(data, rows, { ...EVERYTHING, ...scope });
const lessons = (s) => s.timetable.timetable.flatMap((d) => d.slots.map((l) => l.id));
const papers = (s) => s.papers.map((p) => p.id);

test("by default every school shows, with what is running or to come", () => {
  const all = at({});
  assert.deepEqual(lessons(all), ["joint", "nursing"]);
  assert.deepEqual(papers(all), ["p1", "resit"]);
  assert.deepEqual([all.start, all.end], ["2026-10-05", "2027-06-11"]);
  assert.equal(all.timetable.timetable[0].slots[0].semester, "First Semester");
});

test("a school, a class or a semester narrows it", () => {
  assert.deepEqual(lessons(at({ schoolId: "b" })), ["nursing"]);
  assert.deepEqual([at({ schoolId: "b" }).start, at({ schoolId: "b" }).end], ["2026-10-19", "2027-02-20"]);
  const net = at({ classId: "net" });
  assert.deepEqual([lessons(net), papers(net)], [["joint"], []]);
  // A joint lesson still says who else is in it.
  assert.equal(net.timetable.timetable[0].slots[0].classes.length, 2);
  const lastYear = at({ semesterKey: "25|1" });
  assert.deepEqual([lessons(lastYear), papers(lastYear)], [["last-year"], ["resit"]]);
  const next = at({ classId: "swe", semesterKey: "26|2" });
  assert.deepEqual([lessons(next), next.published], [[], false]);
});

test("a class whose semesters all ended shows the last one", () => {
  assert.deepEqual(rowsIn(rows, { ...EVERYTHING, classId: "old" }).map((r) => r.id), ["5"]);
});

test("changing school keeps what still fits and drops the rest", () => {
  assert.deepEqual(settle(rows, { schoolId: "b", classId: "swe", semesterKey: "26|1" }), { schoolId: "b", classId: null, semesterKey: "26|1" });
  assert.deepEqual(settle(rows, { schoolId: null, classId: "net", semesterKey: "26|2" }), { schoolId: null, classId: "net", semesterKey: null });
  assert.deepEqual(settle(rows, { schoolId: "gone", classId: "swe", semesterKey: null }), { ...EVERYTHING, classId: "swe" });
  assert.deepEqual(settle([], { schoolId: "a" }), EVERYTHING);
});

test("the choices only offer what the teacher has there", () => {
  assert.deepEqual(schoolChoices(rows).map((s) => [s.id, s.hint]), [["a", "3 classes"], ["b", "1 class"]]);
  assert.deepEqual(classChoices(rows, EVERYTHING).map((g) => g.options.map((o) => o.id)), [["net", "old", "swe"], ["nur"]]);
  assert.deepEqual(classChoices(rows, { schoolId: "b" }).map((g) => g.id), ["b"]);
  assert.deepEqual(semesterChoices(rows, EVERYTHING).map((s) => [s.id, s.hint]), [["26|1", "26 · Running now"], ["26|2", "26 · Coming up"], ["25|1", "25 · Ended"]]);
  assert.deepEqual(semesterChoices(rows, { ...EVERYTHING, classId: "net" }).map((s) => s.id), ["26|1"]);
});

test("weeks are only counted when the classes share the same dates", () => {
  assert.equal(semesterOn(at({ schoolId: "a" }).rows, "2026-11-09").id, "1");
  assert.equal(semesterOn(at({}).rows, "2026-11-09"), null);
  assert.equal(semesterOn(at({ schoolId: "a" }).rows, "2027-02-05"), null);
  assert.equal(oneSemester(at({ schoolId: "b" }).rows), "First Semester");
  assert.equal(oneSemester(at({}).rows), "");
});

test("missing data shows nothing, without failing", () => {
  assert.deepEqual(toRows(undefined), []);
  const none = scheduleIn(undefined, [], EVERYTHING);
  assert.deepEqual([none.rows, none.papers, none.start, none.end, none.published], [[], [], null, null, false]);
});

test("filters are counted, and long lists can be searched by name, level or school", () => {
  assert.deepEqual([filterCount(EVERYTHING), filterCount({ schoolId: "a", classId: null, semesterKey: "26|1" })], [0, 2]);
  const groups = classChoices(rows, EVERYTHING).map((g) => ({ title: g.branch.name, options: g.options }));
  const found = (query) => searchGroups(groups, query).map((g) => g.options.map((o) => o.id));
  assert.deepEqual(found("SWE 100"), [["swe"]]);
  assert.deepEqual(found("school b"), [["nur"]]);
  assert.deepEqual([found(" ").length, found("zzz")], [2, []]);
});

test("what can't be shown yet is named with its reason", () => {
  const closed = { id: "c", name: "School C", abbreviation: "C" };
  const extra = (id, specialty, status, courses_count, timetable_published = false) =>
    row(id, specialty, "26|1", status, "2026-10-05", "2027-01-29", B, { courses_count, timetable_published });
  const more = {
    ...data,
    classes: [...data.classes, extra("7", "lab", "ongoing", 1), extra("8", "mid", "ongoing", 0), extra("9", "phy", "upcoming", 1), extra("10", "rad", "ongoing", 1, true)],
    closed_schools: [{ school_branch: closed, reason: "not_activated" }],
  };
  const all = toRows(more);
  const missing = (scope) => missingIn(more, all, settle(all, scope));
  // Not a class without courses of theirs, one still to start, or a published one.
  assert.deepEqual(missing({}).map((m) => [m.id, m.title]), [["c", null], ["7", "lab, Level 100"]]);
  assert.match(missing({})[0].detail, /not activated/);
  assert.deepEqual(missing({ schoolId: "b" }).map((m) => m.id), ["7"]);
  assert.deepEqual(missing({ schoolId: "a" }), []);
  // An API that doesn't say yet.
  assert.deepEqual(missingIn(data, rows, EVERYTHING), []);
  assert.deepEqual(missingIn(undefined, [], EVERYTHING), []);
});
