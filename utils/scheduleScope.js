// What the Schedule shows: every school, class and semester the teacher has,
// or only a chosen school, class or semester. Works on
// GET semester-timetable/teacher/schedule. Plain functions with no imports,
// so they can be tested in Node.
//
// A scope is { schoolId, classId, semesterKey }, null meaning all of them.
// A class is a specialty at a level; the same semester of the same school
// year has one key in every class and school.

export const EVERYTHING = { schoolId: null, classId: null, semesterKey: null };

const list = (v) => (Array.isArray(v) ? v : []);
const text = (v) => String(v ?? "").trim();
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const day = (v) => /^\d{4}-\d{2}-\d{2}/.exec(text(v))?.[0] ?? null;

/** "first semester" -> "First Semester" */
export const semesterName = (name) => text(name).replace(/(^|\s)\S/g, (ch) => ch.toUpperCase());

/** The API's classes -> one row per class and semester. */
export const toRows = (data) =>
  list(data?.classes)
    .filter((c) => c?.id)
    .map((c) => ({
      id: c.id,
      schoolId: c.school_branch?.id ?? null,
      branch: c.school_branch ?? null,
      classId: c.specialty_id ?? null,
      specialty: text(c.specialty_name) || "Class",
      level: text(c.level_name),
      semesterKey: c.semester_key,
      semester: semesterName(c.semester_name) || "Semester",
      schoolYear: text(c.school_year),
      start: day(c.start_date),
      end: day(c.end_date),
      status: c.status ?? null,
      published: c.timetable_published === true,
      teaches: Number(c.courses_count) > 0,
    }));

const fits = (row, { schoolId, classId, semesterKey }) =>
  (!schoolId || row.schoolId === schoolId) &&
  (!classId || row.classId === classId) &&
  (!semesterKey || row.semesterKey === semesterKey);

/**
 * The scope without what the teacher doesn't have in it, so no choice leads
 * nowhere: the school wins over the class, and the class over the semester.
 */
export function settle(rows, scope) {
  let kept = EVERYTHING;
  for (const key of ["schoolId", "classId", "semesterKey"]) {
    const next = { ...kept, [key]: scope?.[key] ?? null };
    if (next[key] && rows.some((row) => fits(row, next))) kept = next;
  }
  return kept;
}

/**
 * The rows a scope shows. Without a semester: those running or to come, or
 * else the last that ended.
 */
export function rowsIn(rows, scope) {
  const all = rows.filter((row) => fits(row, scope));
  if (scope.semesterKey) return all;
  const open = all.filter((row) => row.status !== "finished");
  if (open.length || !all.length) return open;
  const last = all.reduce((a, b) => ((b.end ?? "") > (a.end ?? "") ? b : a));
  return all.filter((row) => row.semesterKey === last.semesterKey);
}

const hasClass = (item, classId) => !classId || list(item?.classes).some((c) => c?.specialty_id === classId);

/**
 * The schedule within a (settled) scope: {
 *   rows, timetable (for toWeekAgenda), papers, examPeriods, classId,
 *   start, end ("YYYY-MM-DD" or null), published }.
 * Lessons and papers get `semester`, its name. A joint lesson keeps all its
 * classes, also when only one of them is chosen.
 */
export function scheduleIn(data, rows, scope) {
  const shown = rowsIn(rows, scope);
  const names = new Map(shown.map((row) => [`${row.schoolId}|${row.semesterKey}`, row.semester]));
  const nameOf = (item) => names.get(`${item?.school_branch?.id ?? null}|${item?.semester_key}`);

  const timetable = list(data?.timetable)
    .map((d) => ({
      day: d?.day,
      slots: list(d?.slots)
        .filter((slot) => nameOf(slot) && hasClass(slot, scope.classId))
        .map((slot) => ({ ...slot, semester: nameOf(slot) })),
    }))
    .filter((d) => d.slots.length);

  // Papers still to come always count, also those of a semester that ended
  // (a resit), or of a class the teacher only invigilates.
  const papers = list(data?.papers)
    .filter(
      (paper) =>
        (!scope.schoolId || paper?.school_branch?.id === scope.schoolId) &&
        (!scope.semesterKey || paper?.semester_key === scope.semesterKey) &&
        hasClass(paper, scope.classId),
    )
    .map((paper) => ({ ...paper, semester: nameOf(paper) ?? semesterName(paper.semester_name) }));

  const dates = papers.map((paper) => day(paper.date)).filter(Boolean);
  const starts = shown.map((row) => row.start).filter(Boolean);
  const ends = shown.map((row) => row.end).filter(Boolean);
  return {
    rows: shown,
    timetable: { timetable },
    papers,
    examPeriods: list(data?.exam_periods),
    classId: scope.classId,
    // Only without a semester do the papers say when the calendar starts.
    start: (starts.length ? starts : dates).sort()[0] ?? null,
    end: [...ends, ...dates].sort().at(-1) ?? null,
    published: shown.some((row) => row.published),
  };
}

const CLOSED = {
  deactivated: "This school has deactivated your account. Contact its administration.",
  not_activated: "Your account is not activated at this school. Contact its administration.",
};

/**
 * What a (settled) scope can't show yet, so an absent lesson has a reason:
 * the schools where the teacher's account is closed (while every school is
 * shown), then the running classes they teach whose timetable is not
 * published: [{ id, title, detail, branch }].
 */
export function missingIn(data, rows, scope) {
  const schools = scope.schoolId || scope.classId ? [] : list(data?.closed_schools).filter((s) => s?.school_branch?.id);
  return [
    ...schools.map((s) => ({
      id: s.school_branch.id,
      title: null,
      detail: CLOSED[s.reason] ?? CLOSED.not_activated,
      branch: s.school_branch,
    })),
    ...rowsIn(rows, scope)
      .filter((row) => row.status === "ongoing" && row.teaches && !row.published)
      .map((row) => ({
        id: row.id,
        title: [row.specialty, row.level].filter(Boolean).join(", "),
        detail: "The school hasn't published this timetable yet.",
        branch: row.branch,
      })),
  ];
}

/**
 * The semester to count weeks in on `key` ("YYYY-MM-DD"), or null when the
 * classes there that day don't all share the same dates.
 */
export function semesterOn(rows, key) {
  const on = rows.filter((row) => row.start && row.end && row.start <= key && key <= row.end);
  return on.length && on.every((row) => row.start === on[0].start && row.end === on[0].end) ? on[0] : null;
}

/** "First Semester", or "" when the rows are of several semesters. */
export const oneSemester = (rows) => {
  const names = new Set(rows.map((row) => row.semester));
  return names.size === 1 ? rows[0].semester : "";
};

const groupBy = (rows, key) => {
  const groups = new Map();
  for (const row of rows) groups.set(row[key], [...(groups.get(row[key]) ?? []), row]);
  return [...groups.values()];
};
const countOf = (rows, key) => new Set(rows.map((row) => row[key])).size;
const classCount = (rows) => plural(countOf(rows, "classId"), "class", "classes");

/** The schools to choose from: [{ id, branch, hint }]. */
export const schoolChoices = (rows) =>
  groupBy(rows, "schoolId").map((same) => ({ id: same[0].schoolId, branch: same[0].branch, hint: classCount(same) }));

/** The classes of the chosen school, or of each: [{ id, branch, options: [{ id, name, hint }] }]. */
export const classChoices = (rows, scope) =>
  groupBy(
    rows.filter((row) => fits(row, { schoolId: scope.schoolId })),
    "schoolId",
  ).map((school) => ({
    id: school[0].schoolId,
    branch: school[0].branch,
    options: groupBy(school, "classId")
      .map(([row]) => ({ id: row.classId, name: row.specialty, hint: row.level }))
      .sort((a, b) => a.name.localeCompare(b.name) || a.hint.localeCompare(b.hint, undefined, { numeric: true })),
  }));

const STATUS = { ongoing: "Running now", upcoming: "Coming up", finished: "Ended" };
const RANK = ["ongoing", "upcoming", "finished"];
const rank = (option) => (RANK.indexOf(option.status) + RANK.length + 1) % (RANK.length + 1);

/** The semesters of the chosen school and class, running ones first: [{ id, name, hint, status }]. */
export const semesterChoices = (rows, scope) =>
  groupBy(
    rows.filter((row) => fits(row, { schoolId: scope.schoolId, classId: scope.classId })),
    "semesterKey",
  )
    .map((same) => {
      const status = RANK.find((s) => same.some((row) => row.status === s)) ?? null;
      const { semesterKey, semester, schoolYear } = same[0];
      const start = same.map((row) => row.start).filter(Boolean).sort()[0] ?? "";
      return { id: semesterKey, name: semester, hint: [schoolYear, STATUS[status]].filter(Boolean).join(" · "), status, start };
    })
    // What ended is listed newest first, the rest in the order they start.
    .sort((a, b) => rank(a) - rank(b) || (a.status === "finished" ? b.start.localeCompare(a.start) : a.start.localeCompare(b.start)));

/** How many filters are on. */
export const filterCount = (scope) => Object.keys(EVERYTHING).filter((key) => scope?.[key]).length;

/** Groups of options with only those that have every word typed; a group's title counts too. */
export function searchGroups(groups, query) {
  const words = text(query).toLowerCase().split(/\s+/).filter(Boolean);
  return groups
    .map((group) => ({
      ...group,
      options: group.options.filter((o) => {
        const all = [o.name, o.hint, group.title].join(" ").toLowerCase();
        return words.every((word) => all.includes(word));
      }),
    }))
    .filter((group) => group.options.length);
}
