import test from "node:test";
import assert from "node:assert/strict";
import { applyPreferenceChanges, phoneStatusInfo, toPreferences } from "./notificationPreferences.mjs";

const body = {
  status: "success",
  data: { push_enabled: true, categories: ["exams", "fees", "teaching", "new_thing"].map((category) => ({ category, enabled: category !== "exams" })) },
};

test("teachers see their categories, teaching first, never fees", () => {
  const { pushEnabled, categories } = toPreferences(body);
  assert.equal(pushEnabled, true);
  assert.deepEqual(categories.map((c) => [c.key, c.enabled]), [["teaching", true], ["exams", false], ["new_thing", true]]);
  assert.equal(categories[2].label, "New thing");
  for (const bad of [null, undefined, {}, { data: {} }, { data: "x" }]) assert.equal(toPreferences(bad), null);
});

test("a change is applied to the saved answer without touching the rest", () => {
  const next = applyPreferenceChanges(body, { categories: { exams: true } });
  assert.equal(next.data.categories[0].enabled, true);
  assert.equal(next.data.push_enabled, true);
  assert.equal(applyPreferenceChanges(body, { push_enabled: false }).data.push_enabled, false);
  assert.equal(body.data.categories[0].enabled, false);
  assert.equal(applyPreferenceChanges(undefined, { push_enabled: false }), undefined);
});

test("the phone card offers what can be done", () => {
  assert.equal(phoneStatusInfo("ask").action, "allow");
  assert.equal(phoneStatusInfo("off").action, "openSettings");
  assert.equal(phoneStatusInfo("disconnected", "no-token").title, "Can't connect for alerts");
  assert.equal(phoneStatusInfo("disconnected", "not-registered").action, "reconnect");
  for (const status of ["on", "app-open-only", "unavailable", "checking"]) assert.equal(phoneStatusInfo(status).action, undefined);
});
