// Where and to whom a teacher teaches: the school branch and the classes on
// each item the API sends, and what one day holds. Plain functions with no
// imports, so they can be tested in Node.

const text = (v) => String(v ?? "").trim();

/**
 * The branch an item comes from (its `school_branch`) as one line:
 * "Experiential Higher Institute (EXHIST)". The abbreviation is left out when
 * there is none or the name already has it.
 */
export function branchLabel(branch) {
  const name = text(branch?.name) || text(branch?.school_name);
  const short = text(branch?.abbreviation);
  if (!name) return short;
  return short && !name.toLowerCase().split(/[\s()]+/).includes(short.toLowerCase()) ? `${name} (${short})` : name;
}

/** One class: "Software Engineering, Level 100". */
export const classLabel = (c) => [text(c?.specialty_name), text(c?.level_name)].filter(Boolean).join(", ");

/** An item's classes on one line: the first, and how many more. */
export function classesLine(classes) {
  const labels = [...new Set((Array.isArray(classes) ? classes : []).map(classLabel).filter(Boolean))];
  if (!labels.length) return "";
  return labels.length === 1 ? labels[0] : `${labels[0]} +${labels.length - 1} more`;
}

/** A lesson several classes have together that day. */
export const sharedLesson = (item) => !item.paper && (item.classes?.length ?? 0) > 1;

const pad = (n) => String(n).padStart(2, "0");
const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/**
 * The lessons of `week` (toWeekAgenda) the teacher really has on `date`. Each
 * class has a lesson only between its own semester's dates, and not while it
 * is in exams; a lesson none of its classes has that day is left out.
 *
 * `examPeriods`: [{ specialty_id, first_day, last_day }], dates "YYYY-MM-DD".
 */
export function lessonsOn(week, date, examPeriods = []) {
  const key = keyOf(date);
  const inExams = (c) =>
    (Array.isArray(examPeriods) ? examPeriods : []).some(
      (e) => e?.specialty_id === c.specialty_id && e.first_day <= key && key <= e.last_day,
    );
  return (week?.[date.getDay()] ?? [])
    .map((lesson) => ({
      ...lesson,
      classes: (lesson.classes ?? []).filter(
        (c) => (!c.starts_on || c.starts_on <= key) && (!c.ends_on || key <= c.ends_on) && !inExams(c),
      ),
    }))
    .filter((lesson) => lesson.classes.length);
}

/**
 * Everything on `date`: the lessons, and the teacher's exam papers (toExamPapers).
 * With `classId`, only lessons that class has that day.
 */
export const dutiesOn = ({ week, papers = [], examPeriods = [], classId = null }, date) => [
  ...lessonsOn(week, date, examPeriods).filter((l) => !classId || l.classes.some((c) => c.specialty_id === classId)),
  ...papers.filter((p) => p.date === keyOf(date)),
];

/** The next day after `date`, up to `last`, with something on it, or null. */
export function nextDutyDay(agenda, date, last) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  for (let i = 0; i < 366; i++) {
    d.setDate(d.getDate() + 1);
    if (last && d > last) return null;
    if (dutiesOn(agenda, d).length) return d;
  }
  return null;
}

const count = (n, one) => (n ? `${n} ${n === 1 ? one : `${one}s`}` : null);

/** "2 lectures · 1 exam paper" for a day's items, or "" for none. */
export const dutiesSummary = (items) => {
  const papers = items.filter((i) => i.paper).length;
  return [count(items.length - papers, "lecture"), count(papers, "exam paper")].filter(Boolean).join(" · ");
};
