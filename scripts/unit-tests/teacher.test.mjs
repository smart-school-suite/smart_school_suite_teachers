import assert from "node:assert/strict";
import test from "node:test";
import { toPersonalSections } from "./teacher.mjs";

test("the teacher's details are listed, with null for what is not recorded", () => {
  const sections = toPersonalSections({ username: " ada ", first_name: "Ada", last_name: "", gender: { name: "female" }, email: "a@b.test", phone: null });
  const values = Object.fromEntries(sections.flatMap((s) => s.rows.map((r) => [r.key, r.value])));
  assert.deepEqual(sections.map((s) => s.title), ["Personal", "Contact"]);
  assert.deepEqual(values, { username: "ada", first_name: "Ada", last_name: null, gender: "Female", email: "a@b.test", phone: null, address: null });
});

test("nobody signed in yet still gives every row", () => {
  assert.ok(toPersonalSections(null).every((s) => s.rows.every((r) => r.value === null)));
});
