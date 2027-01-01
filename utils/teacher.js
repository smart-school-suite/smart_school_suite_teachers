// Read-only helpers over the signed-in teacher returned by /auth/teacher/me.
// Plain ES module with no imports, so the tests can run it in Node.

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

/** "Female" from the gender the school recorded; "" without one. */
export const genderLabel = (user) => {
  const gender = text(user?.gender?.name);
  return gender.charAt(0).toUpperCase() + gender.slice(1);
};

/**
 * The teacher's own details for My account: [{ title, rows: [{ key, label, value }] }].
 * `value` is null when nothing is recorded, so the screen can say so.
 */
export function toPersonalSections(user) {
  const row = (key, label, value) => ({ key, label, value: text(value) || null });
  return [
    {
      title: "Personal",
      rows: [
        row("username", "Username", user?.username),
        row("first_name", "First name", user?.first_name),
        row("last_name", "Last name", user?.last_name),
        row("gender", "Gender", genderLabel(user)),
      ],
    },
    {
      title: "Contact",
      rows: [row("email", "Email", user?.email), row("phone", "Phone", user?.phone), row("address", "Address", user?.address)],
    },
  ];
}
