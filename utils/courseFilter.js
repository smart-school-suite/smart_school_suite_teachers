// The Courses tab's filter: courses (toCourseGroups) at one school, for one
// class or of one semester, or all of them. The scope and its choices are
// those of utils/scheduleScope.js. Plain functions with no imports, so they
// can be tested in Node.

const text = (v) => String(v ?? "").trim();
const plural = (n, one) => `${n} ${n === 1 ? one : `${one}s`}`;

/** One row per course and class, to choose a school, class or semester from. */
export const courseRows = (groups) =>
  groups.flatMap((group) =>
    group.courses.flatMap((course) =>
      (course.classes.length ? course.classes : [null]).map((c) => ({
        id: `${course.id}-${c?.specialty_id ?? ""}`,
        schoolId: course.branch?.id ?? null,
        branch: course.branch,
        classId: c?.specialty_id ?? null,
        specialty: text(c?.specialty_name) || "Class",
        level: text(c?.level_name),
        semesterKey: group.semesterId,
        semester: group.semester,
      })),
    ),
  );

/** The groups with only the courses in the scope; empty ones are dropped and credits recounted. */
export const coursesIn = (groups, { schoolId, classId, semesterKey }) =>
  groups
    .filter((group) => !semesterKey || group.semesterId === semesterKey)
    .map((group) => {
      const courses = group.courses.filter(
        (course) =>
          (!schoolId || course.branch?.id === schoolId) &&
          (!classId || course.classes.some((c) => c.specialty_id === classId)),
      );
      return { ...group, courses, credits: courses.reduce((sum, c) => sum + c.credit, 0) };
    })
    .filter((group) => group.courses.length);

/**
 * "8 courses · 240 students". A student in several of the courses counts
 * once, and with `classId` only that class counts. No students when the API
 * doesn't say.
 */
export function coursesSummary(groups, classId = null) {
  const courses = groups.flatMap((group) => group.courses);
  const classes = new Map(
    courses
      .flatMap((course) => course.classes)
      .filter((c) => c.students_count != null && (!classId || c.specialty_id === classId))
      .map((c) => [c.specialty_id, Number(c.students_count) || 0]),
  );
  const students = [...classes.values()].reduce((sum, n) => sum + n, 0);
  return [plural(courses.length, "course"), classes.size ? plural(students, "student") : null].filter(Boolean).join(" · ");
}
