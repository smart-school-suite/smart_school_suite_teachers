// Read-only helpers over the signed-in teacher returned by /auth/teacher/me.

const text = (v) => String(v ?? "").trim();

/** "Ada Lovelace" from first/last name, else the stored name. */
export const getDisplayName = (user) =>
  [user?.first_name, user?.last_name].map(text).filter(Boolean).join(" ") || text(user?.name);

/** The names of the specialties the teacher chose, each once. */
export const getSpecialtyNames = (user) =>
  Array.from(
    new Set((Array.isArray(user?.specialties) ? user.specialties : []).map((s) => text(s?.specialty_name)).filter(Boolean)),
  );

/** "Software Engineering, Nursing", or "" when the teacher has none yet. */
export const getTeachingLine = (user) => getSpecialtyNames(user).join(", ");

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
