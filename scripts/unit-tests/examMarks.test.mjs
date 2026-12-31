import assert from "node:assert/strict";
import { test } from "node:test";
import { closedNote, courseMarks, evaluate, examPaper, examRows, examSections, examSummary, examsIn, marksSummary, readMark, rowsToSave, searchCandidates, sheetSummary } from "./examMarks.mjs";

const open = { can_enter: true, reason: null };
const exam = (id, start, marked, total = 10, entry = open, more = {}) => ({
  exam_id: id, start_date: start, end_date: start, candidates_count: total, mark_entry: entry, specialty_id: "swe",
  school_branch: { id: "a" }, courses: [{ id: "data", marked_count: marked }], ...more,
});
const grades = [
  { letter_grade: "A", grade_points: 4, minimum_score: 70, maximum_score: 100, result: "passed" },
  { letter_grade: "C", grade_points: 2, minimum_score: 50, maximum_score: 69.99, result: "passed" },
  { letter_grade: "F", grade_points: 0, minimum_score: 0, maximum_score: 49.99, result: "failed" },
];
const sheet = {
  max_mark: 70, ca_max: 30, total_max: 100, grades,
  candidates: [
    { candidate_id: "1", name: "Ada Éboué", matricule: "SW01", ca_mark: 25, mark: 50 },
    { candidate_id: "2", name: "Ben", matricule: null, ca_mark: 10, mark: null },
    { candidate_id: "3", name: "Cho", matricule: "SW03", ca_mark: null, mark: null },
  ],
};

test("exams are ordered by what is left to do", () => {
  const groups = [{ semesterId: "1", semester: "First", exams: [
    exam("done", "2026-12-01", 10), exam("new", "2026-12-20", 0), exam("old", "2026-12-10", 4),
    exam("next", "2027-01-20", 0, 10, { can_enter: false, reason: "not_started" }),
    exam("out", "2026-11-01", 10, 10, { can_enter: false, reason: "published" }),
  ] }];
  const sections = examSections(groups, "2026-12-30");
  assert.deepEqual(sections.map((s) => [s.id, s.exams.map((e) => e.exam_id)]), [["todo", ["old", "new"]], ["ahead", ["next"]], ["earlier", ["done", "out"]]]);
  assert.equal(marksSummary(groups), "2 courses left to mark");
  assert.equal(marksSummary([{ exams: [groups[0].exams[0]] }]), "All marks entered");
  assert.equal(marksSummary([{ exams: [groups[0].exams[3]] }]), "1 exam");
});

test("each course says what to do next", () => {
  const next = (e) => [courseMarks(e, e.courses[0]).status, courseMarks(e, e.courses[0]).action];
  assert.deepEqual(next(exam("x", "", 0)), ["todo", "Enter marks"]);
  assert.deepEqual(next(exam("x", "", 3)), ["started", "Continue"]);
  assert.deepEqual(next(exam("x", "", 10)), ["done", "Edit marks"]);
  assert.deepEqual(next(exam("x", "", 0, 0)), ["closed", null]);
  assert.deepEqual(next(exam("x", "", 9, 10, { can_enter: false, reason: "published" })), ["closed", "View"]);
  assert.deepEqual(next(exam("x", "", 9, 10, { can_enter: false, reason: "school" })), ["closed", null]);
  assert.equal(closedNote(exam("x", "", 0)), null);
  assert.equal(closedNote({ mark_entry: null }), "Your school enters resit marks");
});

test("an exam is summed up over the teacher's courses", () => {
  const two = (a, b, entry) => examSummary(exam("x", "", 0, 10, entry, { courses: [{ id: "a", marked_count: a }, { id: "b", marked_count: b }] }));
  assert.deepEqual(two(0, 0), { courses: 2, students: 10, marked: 0, total: 20, status: "todo", action: "Enter marks" });
  assert.deepEqual([two(10, 0).marked, two(10, 0).action], [10, "Continue marking"]);
  assert.equal(two(10, 10).action, "Edit marks");
  assert.equal(two(10, 0, { can_enter: false, reason: "published" }).action, "View marks");
  assert.equal(two(10, 0, { can_enter: false, reason: "school" }).action, null);
  assert.equal(examSummary({}).courses, 0);
});

test("the next paper is shown, then the last one", () => {
  const one = { date: "2026-12-23", start_time: "08:00", end_time: "10:00" };
  const two = { date: "2026-12-24", start_time: "13:00", end_time: "15:00" };
  const e = { courses: [{ paper: two }, { paper: null }, { paper: one }] };
  assert.deepEqual(examPaper(e, "2026-12-23 09:00"), { paper: one, next: true });
  assert.deepEqual(examPaper(e, "2026-12-23 10:01"), { paper: two, next: true });
  assert.deepEqual(examPaper(e, "2026-12-25 00:00"), { paper: two, next: false });
  assert.equal(examPaper({}, "2026-12-25 00:00"), null);
});

test("exams are narrowed by school, class and semester", () => {
  const groups = [{ semesterId: "1", semester: "First", exams: [exam("x", "", 0), exam("y", "", 0, 1, open, { school_branch: { id: "b" }, specialty_id: "nur" })] }];
  assert.deepEqual(examRows(groups).map((r) => [r.schoolId, r.classId, r.semesterKey]), [["a", "swe", "1"], ["b", "nur", "1"]]);
  assert.equal(examsIn(groups, { schoolId: "b" })[0].exams[0].exam_id, "y");
  assert.deepEqual(examsIn(groups, { semesterKey: "2" }), []);
});

test("what is typed is read as a mark, or refused with the reason", () => {
  assert.deepEqual([readMark("12,5", 30), readMark(" 30 ", 30), readMark("", 30)].map((r) => r.mark), [12.5, 30, null]);
  assert.equal(readMark("12.", 30).mark, 12);
  for (const bad of ["-1", "abc", "1.2.3", ".", "31", "1.234"]) assert.ok(readMark(bad, 30).error, bad);
  assert.equal(readMark("0", 30).mark, 0);
});

test("a mark is graded with the CA mark added", () => {
  const [ada, ben, cho] = sheet.candidates;
  assert.deepEqual([evaluate(sheet, ada).total, evaluate(sheet, ada).letter, evaluate(sheet, ada).passed], [75, "A", true]);
  assert.deepEqual([evaluate(sheet, ben, "39.99").letter, evaluate(sheet, ben, "39.99").passed], ["F", false]);
  assert.equal(evaluate(sheet, ben, "40").letter, "C");
  assert.equal(evaluate(sheet, cho).blocked, true);
  assert.equal(evaluate({ ...sheet, ca_max: null, max_mark: 100 }, { mark: 75, ca_mark: null }).blocked, false);
  assert.ok(evaluate({ ...sheet, grades: grades.slice(0, 1) }, ben, "5").error);
});

test("only valid changes are saved, and clearing a box removes the mark", () => {
  assert.deepEqual(rowsToSave(sheet, { 1: "50", 2: "80", 3: "4" }), []);
  assert.deepEqual(rowsToSave(sheet, { 1: "", 2: "0" }), [{ candidate_id: "1", mark: null }, { candidate_id: "2", mark: 0 }]);
  assert.deepEqual(rowsToSave(sheet, { 2: "12" }, { 2: "No" }), []);
  assert.deepEqual(sheetSummary(sheet, { 2: "5" }), { total: 3, marked: 2, passed: 1, failed: 1, wrong: 0 });
});

test("students are found by name or matricule", () => {
  assert.deepEqual(searchCandidates(sheet.candidates, "eboue").map((c) => c.candidate_id), ["1"]);
  assert.deepEqual(searchCandidates(sheet.candidates, "sw0").length, 2);
});
