// Entering marks: which of a teacher's exams still need some, and what a mark
// is worth as it is typed (GET exam/teacher/exams and the mark sheet,
// GET exam/teacher/exams/{exam}/courses/{course}/marks). Plain functions with
// no imports, so they can be tested in Node.

const list = (v) => (Array.isArray(v) ? v : []);
const text = (v) => String(v ?? "").trim();
const plural = (n, one) => `${n} ${n === 1 ? one : `${one}s`}`;
const round = (n) => Math.round(n * 100) / 100;

/** The screen where the marks of one course in one exam are entered. */
export const marksPath = (examId, courseId) => `/exam-marks/${encodeURIComponent(examId)}?course=${encodeURIComponent(courseId)}`;

/** One row per exam, to choose a school, class or semester from (utils/scheduleScope.js). */
export const examRows = (groups) =>
  groups.flatMap((group) =>
    group.exams.map((exam) => ({
      id: exam.exam_id,
      schoolId: exam.school_branch?.id ?? null,
      branch: exam.school_branch ?? null,
      classId: exam.specialty_id ?? null,
      specialty: text(exam.specialty_name) || "Class",
      level: text(exam.level_name),
      semesterKey: group.semesterId,
      semester: group.semester,
    })),
  );

export const examsIn = (groups, { schoolId, classId, semesterKey }) =>
  groups
    .filter((group) => !semesterKey || group.semesterId === semesterKey)
    .map((group) => ({
      ...group,
      exams: group.exams.filter(
        (exam) => (!schoolId || exam.school_branch?.id === schoolId) && (!classId || exam.specialty_id === classId),
      ),
    }))
    .filter((group) => group.exams.length);

/**
 * What a teacher can do with the marks of one of their courses in an exam:
 * { status, marked, total, hint, action }. `status`: "todo", "started",
 * "done", or "closed" (nothing to do here; `action` only when there is
 * something to look at).
 */
export function courseMarks(exam, course) {
  const total = Number(exam?.candidates_count) || 0;
  const marked = Math.min(Number(course?.marked_count) || 0, total);
  const entry = exam?.mark_entry;
  const count = `${marked} of ${plural(total, "student")} marked`;
  if (!entry?.can_enter) {
    const published = entry?.reason === "published" && marked > 0;
    return { status: "closed", marked, total, hint: published ? count : null, action: published ? "View" : null };
  }
  if (!total) return { status: "closed", marked, total, hint: "No students registered yet", action: null };
  if (marked >= total) return { status: "done", marked, total, hint: `All ${plural(total, "student")} marked`, action: "Edit marks" };
  return marked
    ? { status: "started", marked, total, hint: count, action: "Continue" }
    : { status: "todo", marked, total, hint: `${plural(total, "student")} to mark`, action: "Enter marks" };
}

/** Why no marks can be entered in an exam, or null when they can. */
export function closedNote(exam) {
  const entry = exam?.mark_entry;
  if (entry?.can_enter) return null;
  return (
    {
      school: "Your school enters these marks",
      published: "Results published",
      not_started: "Marks open when the exam starts",
      no_grades: "Your school hasn't set the grades yet",
      no_ca: "Your school hasn't created the CA yet",
    }[entry?.reason] ?? "Your school enters resit marks"
  );
}

/**
 * An exam in short, over all the teacher's courses in it: { courses, students,
 * marked, total, status, action }. `total` is one mark per student per
 * course. `status` and `action` as in courseMarks, for the exam as a whole.
 */
export function examSummary(exam) {
  const each = list(exam?.courses).map((course) => courseMarks(exam, course));
  const marked = each.reduce((sum, course) => sum + course.marked, 0);
  const total = each.reduce((sum, course) => sum + course.total, 0);
  const all = { courses: each.length, students: Number(exam?.candidates_count) || 0, marked, total };
  if (each.some((course) => ["todo", "started"].includes(course.status))) {
    return marked ? { ...all, status: "started", action: "Continue marking" } : { ...all, status: "todo", action: "Enter marks" };
  }
  if (each.some((course) => course.status === "done")) return { ...all, status: "done", action: "Edit marks" };
  return { ...all, status: "closed", action: each.some((course) => course.action) ? "View marks" : null };
}

/**
 * The teacher's paper to show first: { paper, next }. The next one to be
 * written, else the last one written (`next` false), else null.
 * `now`: "YYYY-MM-DD HH:mm".
 */
export function examPaper(exam, now) {
  const at = (paper) => `${paper.date} ${paper.end_time ?? "23:59"}`;
  const papers = list(exam?.courses)
    .map((course) => course.paper)
    .filter((paper) => paper?.date)
    .sort((a, b) => `${a.date} ${a.start_time ?? ""}`.localeCompare(`${b.date} ${b.start_time ?? ""}`));
  if (!papers.length) return null;
  const next = papers.find((paper) => at(paper) >= now);
  return { paper: next ?? papers[papers.length - 1], next: !!next };
}

const coursesLeft = (exam) => list(exam.courses).filter((course) => ["todo", "started"].includes(courseMarks(exam, course).status)).length;

/**
 * The exams by what is left to do: marks to enter first (the oldest exam on
 * top), then those on now or to come, then the rest (the newest on top).
 * `today`: "YYYY-MM-DD".
 */
export function examSections(groups, today) {
  const exams = groups.flatMap((group) => group.exams);
  const start = (exam) => text(exam.start_date) || "9999";
  const todo = exams.filter((exam) => coursesLeft(exam) > 0);
  const rest = exams.filter((exam) => !todo.includes(exam));
  // Still running, but every mark is in: nothing left to come.
  const ahead = (exam) => (text(exam.end_date) || text(exam.start_date)) >= today && !exam.mark_entry?.can_enter;
  const byStart = (a, b) => start(a).localeCompare(start(b));
  return [
    { id: "todo", title: "Marks to enter", exams: todo.sort(byStart) },
    { id: "ahead", title: "Now and coming up", exams: rest.filter(ahead).sort(byStart) },
    { id: "earlier", title: "Earlier exams", exams: rest.filter((exam) => !ahead(exam)).sort((a, b) => byStart(b, a)) },
  ].filter((section) => section.exams.length);
}

/** "3 courses left to mark", "All marks entered", or how many exams there are. */
export function marksSummary(groups) {
  const exams = groups.flatMap((group) => group.exams);
  const left = exams.reduce((sum, exam) => sum + coursesLeft(exam), 0);
  if (left) return `${plural(left, "course")} left to mark`;
  const open = exams.some((exam) => list(exam.courses).some((course) => courseMarks(exam, course).status === "done"));
  return open ? "All marks entered" : plural(exams.length, "exam");
}

// ---- The mark sheet

/** A mark as shown in its box: "12.5", or "" without one. */
export const markText = (mark) => (mark === null || mark === undefined ? "" : String(round(Number(mark))));

/**
 * What was typed: { mark, error }. An empty box is no mark (null). A decimal
 * comma is fine. `error` says why it can't be saved.
 */
export function readMark(typed, max) {
  const value = text(typed).replace(",", ".");
  if (!value) return { mark: null, error: null };
  if (!/^(\d+\.?\d*|\.\d+)$/.test(value)) return { mark: null, error: "Enter a number" };
  if (/\.\d{3,}$/.test(value)) return { mark: null, error: "Use at most 2 decimals" };
  const mark = Number(value);
  return mark > max ? { mark: null, error: `The most is ${markText(max)}` } : { mark, error: null };
}

/** The grade of a total, found the same way the school's results are. */
export const gradeOf = (grades, total) =>
  list(grades).find((g) => total >= Number(g.minimum_score) && total <= Number(g.maximum_score)) ?? null;

/**
 * One student's row, with what the mark in their box is worth:
 * { text, mark, error, total, grade, letter, points, passed, blocked }.
 * `typed` is undefined while the box is as saved. `blocked`: no CA mark to
 * add an exam mark to.
 */
export function evaluate(sheet, candidate, typed) {
  const shown = typed ?? markText(candidate.mark);
  const isExam = sheet.ca_max !== null && sheet.ca_max !== undefined;
  const blocked = isExam && candidate.ca_mark === null;
  const none = { text: shown, mark: null, error: null, total: null, grade: null, letter: null, points: null, passed: null, blocked };
  const { mark, error } = readMark(shown, Number(sheet.max_mark));
  if (error || mark === null) return { ...none, error };
  const total = round(mark + (isExam ? Number(candidate.ca_mark) || 0 : 0));
  const grade = gradeOf(sheet.grades, total);
  if (!grade) return { ...none, error: `Your school has no grade for ${total}` };
  return {
    ...none,
    mark,
    total,
    grade,
    letter: grade.letter_grade || "–",
    points: Number(grade.grade_points) || 0,
    passed: grade.result !== "failed",
  };
}

/** The rows to save: [{ candidate_id, mark }], those typed in that changed and are valid. */
export const rowsToSave = (sheet, typed, refused = {}) =>
  list(sheet?.candidates).flatMap((candidate) => {
    const value = typed[candidate.candidate_id];
    if (value === undefined || refused[candidate.candidate_id]) return [];
    const row = evaluate(sheet, candidate, value);
    if (row.error || row.blocked || row.mark === (candidate.mark === null ? null : round(Number(candidate.mark)))) return [];
    return [{ candidate_id: candidate.candidate_id, mark: row.mark }];
  });

/** { marked, total, passed, failed, wrong } with what is typed counted in. */
export function sheetSummary(sheet, typed = {}) {
  const rows = list(sheet?.candidates).map((candidate) => evaluate(sheet, candidate, typed[candidate.candidate_id]));
  return {
    total: rows.length,
    marked: rows.filter((row) => row.mark !== null).length,
    passed: rows.filter((row) => row.passed === true).length,
    failed: rows.filter((row) => row.passed === false).length,
    wrong: rows.filter((row) => row.error).length,
  };
}

/** Students whose name or matricule has every word typed. */
export function searchCandidates(candidates, query) {
  const fold = (v) => text(v).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const words = fold(query).split(/\s+/).filter(Boolean);
  return list(candidates).filter((c) => words.every((word) => fold(`${c.name} ${c.matricule ?? ""}`).includes(word)));
}
