// Teachers can work in several school branches with one account. Each request
// is about one of them: the one chosen in Settings, sent as X-School-Branch,
// or the one the API picks when none was chosen.
// Plain ES module with no imports, so the tests can run it in Node.

export const BRANCH_HEADER = "X-School-Branch";

const LOST_CODES = ["BRANCH_ACCESS_DENIED", "ACCOUNT_DEACTIVATED", "SUBSCRIPTION_INACTIVE"];

/**
 * True when the chosen branch can't be used any more: the teacher left it, is
 * deactivated there, or their activation for it ended. Another of their
 * branches may still be open, so this alone must not sign them out.
 */
export const isBranchLost = (error) => {
  if (error?.response?.status !== 403) return false;
  if (!error.config?.headers?.[BRANCH_HEADER] || error.config.branchDropped) return false;
  const data = error.response.data ?? {};
  return LOST_CODES.includes(data?.meta?.error_code ?? data?.message);
};

/** Rows for the branch list: { id, name, hint, current, open }. */
export const branchOptions = (branches) => {
  const list = (Array.isArray(branches) ? branches : []).filter((branch) => branch?.id);
  return list.map((branch) => {
    const place = [branch.school_name, branch.city].filter((part) => part && part !== branch.name).join(" · ");
    const closed =
      branch.status !== "active"
        ? "Your account is deactivated here"
        : !branch.activated
          ? "Your account is not activated here"
          : null;
    return {
      id: branch.id,
      name: branch.name || "School branch",
      hint: closed ?? place,
      current: branch.is_current === true,
      open: closed === null,
    };
  });
};
