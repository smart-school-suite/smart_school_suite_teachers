import assert from "node:assert/strict";
import test from "node:test";
import { joinedOn, qualificationRow, specialtyRows, standing } from "./schoolRecords.mjs";

test("a specialty is listed once with its levels", () => {
  const rows = specialtyRows([
    { specialty_name: "Nursing", level_name: "Level 100" },
    { specialty_name: "Software", level_name: "Level 100" },
    { specialty_name: "Software", level_name: "Level 200" },
    { specialty_name: "Law", level_name: null },
    { specialty_name: null },
  ]);
  assert.deepEqual(rows, [
    { name: "Nursing", levels: "Level 100" },
    { name: "Software", levels: "Level 100, Level 200" },
    { name: "Law", levels: "" },
  ]);
  assert.deepEqual(specialtyRows(null), []);
});

test("the standing says why a school is closed to the teacher", () => {
  assert.equal(standing({ status: "active", activated: true }).label, "Active");
  assert.equal(standing({ status: "active", activated: false }).label, "Not activated");
  assert.equal(standing({ status: "inactive", activated: true }).label, "Deactivated");
});

test("dates and qualifications read plainly", () => {
  assert.equal(joinedOn("2026-01-05"), "5 Jan 2026");
  assert.equal(joinedOn(null), "");
  assert.deepEqual(qualificationRow({ name: "MSc", field_of_study: "Computing", institution: "Buea", year: "2018" }), { title: "MSc, Computing", detail: "Buea · 2018" });
  assert.deepEqual(qualificationRow({ name: "BSc" }), { title: "BSc", detail: "" });
});
