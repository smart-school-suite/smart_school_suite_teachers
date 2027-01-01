// What each school records about the teacher (GET auth/teacher/schools),
// ready to show. Plain ES module with no imports, so the tests can run it in Node.

const text = (v) => String(v ?? "").trim();

/** Each specialty once, with the levels the teacher may teach it at: [{ name, levels: "Level 100, Level 200" }]. */
export function specialtyRows(specialties) {
  const rows = new Map();
  for (const item of Array.isArray(specialties) ? specialties : []) {
    const name = text(item?.specialty_name);
    if (!name) continue;
    const levels = rows.get(name) ?? rows.set(name, new Set()).get(name);
    if (text(item.level_name)) levels.add(text(item.level_name));
  }
  return [...rows].map(([name, levels]) => ({ name, levels: [...levels].join(", ") }));
}

/** The teacher's standing at a school: { label, tone, note } (note: what it means when it is not active). */
export function standing(record) {
  if (record?.status !== "active") {
    return { label: "Deactivated", tone: "danger", note: "This school has deactivated your account. Contact its administration to work there again." };
  }
  if (!record.activated) {
    return { label: "Not activated", tone: "warn", note: "Your account is not activated at this school. Contact its administration." };
  }
  return { label: "Active", tone: "ok", note: null };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-01-05" -> "5 Jan 2026"; "" without a date. */
export function joinedOn(date) {
  const [, year, month, day] = /^(\d{4})-(\d{2})-(\d{2})/.exec(text(date)) ?? [];
  return year ? `${Number(day)} ${MONTHS[Number(month) - 1]} ${year}` : "";
}

/** A qualification in two lines: { title: "Master of Science, Computing", detail: "University of Buea · 2018" }. */
export const qualificationRow = (q) => ({
  title: [text(q?.name), text(q?.field_of_study)].filter(Boolean).join(", "),
  detail: [text(q?.institution), text(q?.year)].filter(Boolean).join(" · "),
});
