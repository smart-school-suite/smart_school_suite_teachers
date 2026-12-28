// Turns GET school-semester/teacher/semesters into what the Semester tab
// shows: the teacher's semester now, and every semester grouped by school year.
import { semesterLabel } from "./courseData";
import { classLabel } from "./teaching";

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
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

/** The status from the dates when the API gives none. */
const statusFrom = (start, end, today) => {
  if (start && today < start) return "upcoming";
  if (end && today > end) return "finished";
  if (start && end) return "ongoing";
  return null;
};

/**
 * One API row -> {
 *   id, name, schoolYear, branch, classes, start, end, status,
 *   isCurrent, timetablePublished, courses, credits,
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
  return {
    id: String(raw?.id ?? ""),
    name: semesterLabel(raw?.semester_name),
    order: num(raw?.semester_count),
    schoolYear: raw?.school_year ? String(raw.school_year) : null,
    branch: raw?.school_branch ?? null,
    // The classes the teacher has in it; each has its own dates.
    classes: (Array.isArray(raw?.classes) ? raw.classes : []).map((c) => ({
      id: String(c.school_semester_id ?? c.specialty_id),
      name: classLabel(c),
      start: parseDay(c.start_date),
      end: parseDay(c.end_date),
      courses: num(c.courses_count),
    })),
    start,
    end,
    status,
    isCurrent: raw?.is_current === true,
    timetablePublished: raw?.timetable_published === true,
    courses: num(raw?.courses_count),
    credits: num(raw?.total_credits),
    totalDays,
    daysDone: status === "upcoming" ? 0 : status === "finished" ? totalDays : daysDone,
    daysLeft: end ? Math.max(0, daysBetween(today, end)) : null,
    daysToStart: start ? Math.max(0, daysBetween(today, start)) : null,
    progress: status === "finished" ? 1 : status === "upcoming" || !totalDays ? 0 : daysDone / totalDays,
  };
}

/**
 * The API body -> { current, years: [{ id, title, semesters }] }.
 * The API sends the newest school year first, then semesters in order; that
 * order is kept.
 */
export function toSemesterOverview(body, now = new Date()) {
  const rows = Array.isArray(body?.data) ? body.data : Array.isArray(body) ? body : [];
  const semesters = rows.filter((r) => r?.id).map((r) => toSemester(r, now));
  const years = [];
  for (const s of semesters) {
    const key = s.schoolYear ?? "unknown";
    let year = years.find((y) => y.id === key);
    if (!year) {
      year = {
        id: key,
        title: s.schoolYear ? `${s.schoolYear} school year` : "School year",
        semesters: [],
      };
      years.push(year);
    }
    year.semesters.push(s);
  }
  return { current: semesters.find((s) => s.isCurrent) ?? null, years, count: semesters.length };
}

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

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

/** The line under the progress bar of the current semester. */
export function semesterProgressLine(s) {
  if (s.status === "ongoing" && s.totalDays) {
    const week = Math.max(1, Math.ceil(s.daysDone / 7));
    const weeks = Math.max(week, Math.ceil(s.totalDays / 7));
    const left = s.daysLeft === 0 ? "ends today" : `${plural(s.daysLeft, "day")} left`;
    return `Week ${week} of ${weeks} · ${left}`;
  }
  if (s.status === "upcoming" && s.totalDays) return `${plural(Math.ceil(s.totalDays / 7), "week")} long`;
  if (s.status === "finished") return "This semester has ended";
  return null;
}

export const courseLine = (s) => (s.courses ? `${plural(s.courses, "course")} · ${plural(s.credits, "credit")}` : "No courses yet");
