// Turns the exams response into what the Exams screen
// shows. Every function tolerates missing or partial data.
import { semesterLabel } from "./courseData";
import { examPaper } from "./examMarks";
import { dayKey, localDate } from "./examTimetable";
import { formatClock, fromDateKey } from "./schedule";
import { TAG_COLORS } from "./tagColors";

/** The seeded exam type names misspell "Continuous Assessment"; show it correctly. */
export const examDisplayName = (name) =>
  String(name ?? "Exam")
    .replace(/continou?s\s+acc?ess?ment/i, "Continuous Assessment")
    .trim();

// Exam kinds are plain information, so they use the soft tag colours.
const KINDS = {
  ca: { id: "ca", label: "CA", ...TAG_COLORS.violet },
  exam: { id: "exam", label: "Exam", ...TAG_COLORS.indigo },
  resit: { id: "resit", label: "Resit", ...TAG_COLORS.fuchsia },
};

/** CA, Exam or Resit: the API's exam_kind, else guessed from the exam's name. */
export const examKind = (name, kind) => {
  if (KINDS[kind]) return KINDS[kind];
  const n = String(name ?? "");
  if (/resit/i.test(n)) return KINDS.resit;
  if (/\bCA\b|continou?s|assessment|accessment/i.test(n)) return KINDS.ca;
  return KINDS.exam;
};

/** The exams response -> [{ semesterId, semester, exams[] }], exams in date order. */
export function toExamGroups(response) {
  return (Array.isArray(response) ? response : [])
    .map((group, i) => ({
      semesterId: group?.semesterId ?? `semester-${i}`,
      semester: semesterLabel(group?.semester),
      exams: (Array.isArray(group?.exams) ? group.exams : [])
        .filter((e) => e?.exam_id)
        .sort((a, b) => (fromDateKey(a.start_date) ?? 0) - (fromDateKey(b.start_date) ?? 0)),
    }))
    .filter((g) => g.exams.length);
}

/** "13 – 24 Dec 2026", "28 Nov – 3 Dec 2026" or "30 Dec 2026 – 4 Jan 2027": the exam window, short. */
export function examPeriod(start, end) {
  const a = fromDateKey(start);
  const b = fromDateKey(end);
  if (!a) return null;
  const full = (d) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  if (!b || b <= a) return full(a);
  if (a.getFullYear() !== b.getFullYear()) return `${full(a)} – ${full(b)}`;
  if (a.getMonth() !== b.getMonth()) {
    return `${a.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} – ${full(b)}`;
  }
  return `${a.getDate()} – ${full(b)}`;
}

/** Whole days from start to end, both included ("12 days"). */
export function examDays(start, end) {
  const a = fromDateKey(start);
  const b = fromDateKey(end);
  if (!a || !b || b < a) return null;
  const days = Math.round((b - a) / 86400000) + 1;
  return `${days} ${days === 1 ? "day" : "days"}`;
}

/**
 * The teacher's paper in an exam to show at `now` (a Date), in words:
 * { text: "Thu 24 Dec · 1:00 PM · Hall A", next }, or null. `next` is false
 * when all their papers have been written.
 */
export function paperLine(exam, now) {
  const clock = [now.getHours(), now.getMinutes()].map((n) => String(n).padStart(2, "0")).join(":");
  const found = examPaper(exam, `${dayKey(now)} ${clock}`);
  const at = found ? localDate(found.paper.date, found.paper.start_time ?? undefined) : null;
  if (!at) return null;
  const day = at.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  return { next: found.next, text: [day, found.paper.start_time ? formatClock(at) : null, found.paper.halls?.[0]].filter(Boolean).join(" · ") };
}

const fold = (text) =>
  String(text ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** Everything a teacher might type to find an exam, folded for matching. */
const examSearchText = (exam, semester) =>
  fold(
    [
      examDisplayName(exam.exam_name),
      exam.exam_name,
      examKind(exam.exam_name, exam.exam_kind)?.label,
      exam.specialty_name,
      exam.level_name,
      semester,
      examPeriod(exam.start_date, exam.end_date),
      ...(exam.courses ?? []).flatMap((c) => [c.course_code, c.course_title]),
      exam.invigilation_count ? "invigilating invigilation" : "",
    ].join(" "),
  );

/**
 * Exam groups narrowed to the exams that match `query`: every word of it must
 * appear in the exam's name, kind (CA, exam, resit), specialty, level,
 * semester, dates ("dec") or the teacher's courses in it. Groups left empty are dropped. A blank query
 * returns the groups unchanged.
 */
export function searchExamGroups(groups, query) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return groups ?? [];
  return (groups ?? [])
    .map((g) => ({
      ...g,
      exams: g.exams.filter((exam) => {
        const text = examSearchText(exam, g.semester);
        return words.every((w) => text.includes(w));
      }),
    }))
    .filter((g) => g.exams.length);
}
