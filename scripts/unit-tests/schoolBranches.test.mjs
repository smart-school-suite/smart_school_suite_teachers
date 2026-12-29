import assert from "node:assert/strict";
import test from "node:test";
import { BRANCH_HEADER, branchOptions, isBranchLost } from "./schoolBranches.mjs";

const refusal = (code, config = { headers: { [BRANCH_HEADER]: "b1" } }, status = 403) => ({
  config,
  response: { status, data: { meta: { error_code: code } } },
});

test("a refused chosen branch is dropped, once, and only for branch reasons", () => {
  for (const code of ["BRANCH_ACCESS_DENIED", "ACCOUNT_DEACTIVATED", "SUBSCRIPTION_INACTIVE"]) {
    assert.equal(isBranchLost(refusal(code)), true);
  }
  assert.equal(isBranchLost(refusal("FORBIDDEN")), false);
  assert.equal(isBranchLost(refusal("BRANCH_ACCESS_DENIED", undefined, 401)), false);
  // No branch was chosen, or it was already dropped: the refusal is about the account.
  assert.equal(isBranchLost(refusal("SUBSCRIPTION_INACTIVE", { headers: {} })), false);
  assert.equal(isBranchLost(refusal("SUBSCRIPTION_INACTIVE", { headers: { [BRANCH_HEADER]: "b1" }, branchDropped: true })), false);
  assert.equal(isBranchLost(new Error("offline")), false);
});

test("the list says where each branch is, or why it can't be opened", () => {
  const options = branchOptions([
    { id: "a", name: "Main", school_name: "City School", city: "Buea", status: "active", activated: true, is_current: true },
    { id: "b", name: "Annex", status: "active", activated: false },
    { id: "c", name: "College", status: "inactive", activated: true },
  ]);
  assert.deepEqual(options.map((option) => [option.id, option.hint, option.current, option.open]), [
    ["a", "City School · Buea", true, true],
    ["b", "Your account is not activated here", false, false],
    ["c", "Your account is deactivated here", false, false],
  ]);
  assert.deepEqual(branchOptions(null), []);
});
