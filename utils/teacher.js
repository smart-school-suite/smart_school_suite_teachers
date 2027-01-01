// Read-only helpers over the signed-in teacher returned by /auth/teacher/me.

const text = (v) => String(v ?? "").trim();

/** "Ada Lovelace" from first/last name, else the stored name. */
export const getDisplayName = (user) =>
  [user?.first_name, user?.last_name].map(text).filter(Boolean).join(" ") || text(user?.name);

/** The school and the branch the teacher works at: { school, branch }. */
export const getSchoolNames = (user) => ({
  school: text(user?.schoolbranches?.school?.name),
  branch: text(user?.schoolbranches?.name),
});

/** "@ada.l" for showing a username; "" when there is none. */
export const usernameHandle = (username) => {
  const u = text(username).replace(/^@+/, "");
  return u ? `@${u}` : "";
};
