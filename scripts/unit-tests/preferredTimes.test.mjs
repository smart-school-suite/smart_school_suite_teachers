import assert from "node:assert/strict";
import test from "node:test";
import {
  busyCells, cellsFrom, halfDayCells, hoursLabel, rangeLabel, sameCells, timesFrom, timesSummary, toggleCells, withoutTime,
} from "./preferredTimes.mjs";

const at = (h) => `${String(h).padStart(2, "0")}:00`;
const periods = Array.from({ length: 9 }, (_, i) => ({ start_time: at(8 + i), end_time: at(9 + i) }));
const time = (day, from, to) => ({ day, start_time: at(from), end_time: at(to) });

test("periods that follow each other become one time, and come back as the same cells", () => {
  const cells = new Set(["wednesday|6", "monday|1", "monday|0", "monday|3"]);
  const times = timesFrom(cells, periods);
  assert.deepEqual(times, [time("monday", 8, 10), time("monday", 11, 12), time("wednesday", 14, 15)]);
  assert.ok(sameCells(cellsFrom(times, periods), cells));
});

test("copied times keep only the periods they cover, and leave lessons out", () => {
  const busy = busyCells([{ day: "monday", start_time: "08:30", end_time: "09:30" }], periods);
  assert.deepEqual([...busy], ["monday|0", "monday|1"]);
  // From a school with other hours: 07:30-11:00 covers 8, 9 and 10 here.
  assert.deepEqual([...cellsFrom([{ day: "monday", start_time: "07:30", end_time: "11:00" }], periods, busy)], ["monday|2"]);
});

test("a day or a period is ticked whole, then unticked, never touching lessons", () => {
  const busy = new Set(["monday|1"]);
  const all = toggleCells(new Set(["monday|0"]), ["monday|0", "monday|1", "monday|2"], busy);
  assert.deepEqual([...all], ["monday|0", "monday|2"]);
  assert.equal(toggleCells(all, ["monday|0", "monday|1", "monday|2"], busy).size, 0);
  assert.equal(toggleCells(new Set(), ["monday|1"], busy).size, 0);
});

test("removing a time leaves the others", () => {
  const cells = cellsFrom([time("monday", 8, 10), time("monday", 11, 12)], periods);
  assert.deepEqual([...withoutTime(cells, time("monday", 8, 10), periods)], ["monday|3"]);
});

test("mornings and afternoons split at noon on working days", () => {
  const days = ["monday", "saturday"];
  assert.deepEqual(halfDayCells("morning", days, periods), ["monday|0", "monday|1", "monday|2", "monday|3"]);
  assert.equal(halfDayCells("afternoon", days, periods).length, 5);
});

test("times read naturally", () => {
  assert.equal(rangeLabel(time("monday", 8, 10)), "8:00 – 10:00 AM");
  assert.equal(rangeLabel(time("monday", 11, 13)), "11:00 AM – 1:00 PM");
  assert.equal(hoursLabel(90), "1h 30m");
  assert.equal(timesSummary([time("monday", 8, 10), time("friday", 8, 9)]), "Mon, Fri · 3h a week");
  assert.equal(timesSummary([]), "");
});
