import assert from "node:assert/strict";
import { test } from "node:test";
import { courseRows, coursesIn, coursesSummary } from "./courseFilter.mjs";

const A = { id: "a", name: "School A" };
const B = { id: "b", name: "School B" };
const swe = { specialty_id: "swe", specialty_name: "Software", level_name: "Level 100", students_count: 40 };
const cs = { specialty_id: "cs", specialty_name: "Computing", level_name: "Level 100", students_count: 1 };
const nur = { specialty_id: "nur", specialty_name: "Nursing", level_name: "Level 200", students_count: 25 };
const course = (id, credit, branch, classes) => ({ id, credit, branch, classes });
const groups = [
  { semesterId: "1", semester: "First semester", credits: 12, courses: [course("own", 4, A, [swe]), course("joint", 3, A, [swe, cs]), course("bio", 5, B, [nur])] },
  { semesterId: "2", semester: "Second semester", credits: 2, courses: [course("new", 2, B, [])] },
];
const ids = (list) => list.map((g) => g.courses.map((c) => c.id));

test("courses are narrowed by school, class and semester, and credits follow", () => {
  assert.deepEqual(ids(coursesIn(groups, {})), [["own", "joint", "bio"], ["new"]]);
  assert.deepEqual(ids(coursesIn(groups, { schoolId: "b" })), [["bio"], ["new"]]);
  assert.deepEqual(ids(coursesIn(groups, { classId: "cs" })), [["joint"]]);
  assert.deepEqual(ids(coursesIn(groups, { schoolId: "b", semesterKey: "2" })), [["new"]]);
  assert.equal(coursesIn(groups, { schoolId: "a" })[0].credits, 7);
});

test("there is a row for each class, and one for a course without any", () => {
  const rows = courseRows(groups);
  assert.deepEqual(rows.map((r) => [r.schoolId, r.classId, r.semesterKey]), [["a", "swe", "1"], ["a", "swe", "1"], ["a", "cs", "1"], ["b", "nur", "1"], ["b", null, "2"]]);
});

test("a class in several courses counts its students once", () => {
  assert.equal(coursesSummary(groups), "4 courses · 66 students");
  assert.equal(coursesSummary(coursesIn(groups, { classId: "cs" }), "cs"), "1 course · 1 student");
  assert.equal(coursesSummary([groups[1]]), "1 course");
});
