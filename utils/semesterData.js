// Turns GET school-semester/teacher/semesters into what the Semester tab
// shows: the teacher's semesters, one per class, under the school they are at.
import { semesterLabel } from "./courseData";
import { branchLabel, classLabel } from "./teaching";

const DAY = 86400000;

/** "2026-01-15" -> a local date at midnight (no time zone shift), or null. */
export const parseDay = (value) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value ?? ""));
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
};

/** "12 Jan", or "12 Jan 2026" with the year. */
export const formatDay = (d, withYear = false) =>
  d ? d.toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}) }) : "";

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const daysBetween = (a, b) => Math.round((startOfDay(b) - startOfDay(a)) / DAY);

/** The status from the dates when the API gives none. */
const statusFrom = (start, end, today) => {
  if (start && today < start) return "upcoming";
  if (end && today > end) return "finished";
  if (start && end) return "ongoing";
  return null;
};

const PREFERRED = ["open", "not_used", "published", "ended"];

/**
 * One API row (a class and semester) -> {
 *   id, specialty, level, title, name, schoolYear, branch, courses,
 *   start, end, status, timetablePublished,
 *   preferred: { status: "open" | "not_used" | "published" | "ended", times },
 *   totalDays, daysDone, daysLeft, daysToStart, progress (0..1),
 * }
 */
export function toSemester(raw, now = new Date()) {
  const today = startOfDay(now);
  const start = parseDay(raw?.start_date);
  const end = parseDay(raw?.end_date);
  const status = ["upcoming", "ongoing", "finished"].includes(raw?.status) ? raw.status : statusFrom(start, end, today);
  const totalDays = start && end ? Math.max(1, daysBetween(start, end) + 1) : null;
  const daysDone = totalDays === null ? null : Math.min(totalDays, Math.max(0, daysBetween(start, today) + 1));
  const preferred = raw?.preferred_times;
  return {
    id: String(raw?.id ?? ""),
    specialty: String(raw?.specialty_name ?? "").trim() || "Specialty",
    level: String(raw?.level_name ?? "").trim(),
    title: classLabel(raw) || "Specialty",
    name: semesterLabel(raw?.semester_name),
    schoolYear: raw?.school_year ? String(raw.school_year) : null,
    branch: raw?.school_branch ?? null,
    courses: (Array.isArray(raw?.courses) ? raw.courses : []).map((c) => ({
      id: String(c?.id),
      code: String(c?.course_code ?? ""),
      title: String(c?.course_title ?? ""),
    })),
    start,
    end,
    status,
    timetablePublished: raw?.timetable_published === true,
    preferred: {
      // An unknown status must not invite choosing times that can't be saved.
      status: PREFERRED.includes(preferred?.status) ? preferred.status : "not_used",
      times: Array.isArray(preferred?.times) ? preferred.times : [],
    },
    totalDays,
    daysDone: status === "upcoming" ? 0 : status === "finished" ? totalDays : daysDone,
    daysLeft: end ? Math.max(0, daysBetween(today, end)) : null,
    daysToStart: start ? Math.max(0, daysBetween(today, start)) : null,
    progress: status === "finished" ? 1 : status === "upcoming" || !totalDays ? 0 : daysDone / totalDays,
  };
}

// Those whose times can still be chosen come first, then running, then the
// next to start, then the last to end.
const RANK = { ongoing: 1, upcoming: 2, finished: 4 };
const rank = (s) => (s.preferred.status === "open" ? 0 : (RANK[s.status] ?? 3));
const byRelevance = (a, b) =>
  rank(a) - rank(b) ||
  (a.status === "finished" ? (b.end ?? 0) - (a.end ?? 0) : (a.start ?? 0) - (b.start ?? 0)) ||
  a.title.localeCompare(b.title);

/** The API body -> [{ id, branch, semesters }], one per school, in the API's order. */
export function toSchools(body, now = new Date()) {
  const schools = new Map();
  for (const row of Array.isArray(body?.data) ? body.data : []) {
    if (!row?.id) continue;
    const s = toSemester(row, now);
    const id = String(s.branch?.id ?? "school");
    if (!schools.has(id)) schools.set(id, { id, branch: s.branch, semesters: [] });
    schools.get(id).semesters.push(s);
  }
  return [...schools.values()].map((school) => ({ ...school, semesters: school.semesters.sort(byRelevance) }));
}

const keepIn = (schools, keep) =>
  schools
    .map((school) => ({ ...school, semesters: school.semesters.filter((s) => keep(s, school)) }))
    .filter((school) => school.semesters.length);

/** Every word typed must be in the specialty, level, semester, school year, school or a course. */
export function searchSchools(schools, query) {
  const words = String(query ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return schools;
  return keepIn(schools, (s) => {
    const text = [
      s.title,
      s.name,
      s.schoolYear,
      branchLabel(s.branch),
      s.branch?.school_name,
      ...s.courses.flatMap((c) => [c.code, c.title]),
    ]
      .join(" ")
      .toLowerCase();
    return words.every((w) => text.includes(w));
  });
}

const TABS = [
  { id: "all", label: "All" },
  { id: "ongoing", label: "Ongoing" },
  { id: "upcoming", label: "Upcoming" },
  { id: "finished", label: "Ended" },
];
export const inTab = (schools, tab) => (tab === "all" ? schools : keepIn(schools, (s) => s.status === tab));
export const countSemesters = (schools) => schools.reduce((sum, school) => sum + school.semesters.length, 0);
/** "All" and each status some semester has, with how many. */
export const toStatusTabs = (schools) =>
  TABS.map((t) => ({ ...t, count: countSemesters(inTab(schools, t.id)) })).filter((t) => t.count);

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "5 semesters at 2 schools" */
export const teachingSummary = (schools) => {
  const count = countSemesters(schools);
  if (!count) return "";
  return `${plural(count, "semester")}${schools.length > 1 ? ` at ${schools.length} schools` : ""}`;
};

/** "12 Jan – 30 May 2026"; the year shows once when both dates share it. */
export const dateRange = (s) => {
  if (!s.start && !s.end) return "Dates not set yet";
  if (!s.start || !s.end) return s.start ? `From ${formatDay(s.start, true)}` : `Until ${formatDay(s.end, true)}`;
  const sameYear = s.start.getFullYear() === s.end.getFullYear();
  return `${formatDay(s.start, !sameYear)} – ${formatDay(s.end, true)}`;
};

/** "Ongoing", "Starts in 3 days", "Ended" ... for the status pill. */
export function semesterStatusLabel(s) {
  if (s.status === "ongoing") return "Ongoing";
  if (s.status === "upcoming") {
    if (s.daysToStart === 0) return "Starts today";
    if (s.daysToStart === 1) return "Starts tomorrow";
    return s.daysToStart !== null && s.daysToStart <= 30 ? `Starts in ${s.daysToStart} days` : "Upcoming";
  }
  if (s.status === "finished") return "Ended";
  return "No dates yet";
}

/** "Week 13 of 18 · 32 days left" while the semester runs. */
export function semesterProgressLine(s) {
  if (s.status !== "ongoing" || !s.totalDays) return null;
  const week = Math.max(1, Math.ceil(s.daysDone / 7));
  const weeks = Math.max(week, Math.ceil(s.totalDays / 7));
  return `Week ${week} of ${weeks} · ${s.daysLeft === 0 ? "ends today" : `${plural(s.daysLeft, "day")} left`}`;
}

/** Why the preferred times can't be changed, or null when they can. */
export const closedReason = (s) =>
  ({
    ended: "This semester has ended, so times can no longer be changed.",
    published: "The timetable is out, so times can no longer be changed.",
    not_used: "This school plans its timetables without teachers’ preferred times.",
  })[s?.preferred?.status] ?? null;
