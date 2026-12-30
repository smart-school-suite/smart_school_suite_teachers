import assert from "node:assert/strict";
import { test } from "node:test";
import { branchLabel, classesLine, dutiesOn, dutiesSummary, lessonsOn, nextDutyDay } from "./teaching.mjs";

const swe = { specialty_id: "swe", specialty_name: "Software Engineering", level_name: "Level 100", starts_on: "2026-10-05", ends_on: "2027-01-29" };
const cs = { specialty_id: "cs", specialty_name: "Computer Science", level_name: "Level 100", starts_on: "2026-10-12", ends_on: "2027-02-05" };
const day = (key) => new Date(`${key}T00:00:00`);
// Mondays: one lesson for Software Engineering, one joint with Computer Science.
const week = { 1: [{ id: "own", classes: [swe] }, { id: "joint", classes: [swe, cs] }] };
const ids = (items) => items.map((i) => i.id);

test("a branch shows its name with its abbreviation once", () => {
  assert.equal(branchLabel({ name: "Higher Institute", abbreviation: "EXHIST" }), "Higher Institute (EXHIST)");
  assert.equal(branchLabel({ name: "Higher Institute (EXHIST)", abbreviation: "EXHIST" }), "Higher Institute (EXHIST)");
  assert.equal(branchLabel({ name: "Higher Institute", abbreviation: null }), "Higher Institute");
  assert.equal(branchLabel(null), "");
});

test("classes show the first and how many more", () => {
  assert.equal(classesLine([swe]), "Software Engineering, Level 100");
  assert.equal(classesLine([swe, cs]), "Software Engineering, Level 100 +1 more");
  assert.equal(classesLine(undefined), "");
});

test("a class has lessons only during its own semester", () => {
  assert.deepEqual(ids(lessonsOn(week, day("2026-09-28"))), []);
  const first = lessonsOn(week, day("2026-10-05"));
  assert.deepEqual(first.map((l) => l.classes.length), [1, 1]);
  assert.deepEqual(ids(lessonsOn(week, day("2027-02-01"))), ["joint"]);
});

test("a class in exams has no lessons, the others go on, and papers are added", () => {
  const agenda = {
    week,
    examPeriods: [{ specialty_id: "swe", first_day: "2026-11-23", last_day: "2026-11-27" }],
    papers: [{ id: "paper", paper: true, date: "2026-11-23" }],
  };
  const items = dutiesOn(agenda, day("2026-11-23"));
  assert.deepEqual(ids(items), ["joint", "paper"]);
  assert.deepEqual(items[0].classes, [cs]);
  assert.equal(dutiesSummary(items), "1 lecture · 1 exam paper");
  assert.deepEqual(ids(dutiesOn(agenda, day("2026-11-30"))), ["own", "joint"]);
  assert.equal(dutiesSummary([]), "");
});

test("a chosen class only has its own lessons, and not while it is in exams", () => {
  const agenda = { week, classId: "cs", examPeriods: [{ specialty_id: "cs", first_day: "2026-11-23", last_day: "2026-11-27" }] };
  assert.deepEqual(ids(dutiesOn(agenda, day("2026-11-16"))), ["joint"]);
  assert.deepEqual(ids(dutiesOn(agenda, day("2026-11-23"))), []);
  // From that Monday, the next lesson is a week later; after the semester there is none.
  assert.equal(nextDutyDay(agenda, day("2026-11-16"), day("2027-02-05")).getDate(), 30);
  assert.equal(nextDutyDay(agenda, day("2027-02-01"), day("2027-02-05")), null);
});
