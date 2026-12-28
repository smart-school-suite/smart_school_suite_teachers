// Turns the course API responses into what
// the Courses screen shows. Every function tolerates missing or partial data.
import { richTextOrEmpty, richTextToPlain } from "./richText";
import { TAG_COLORS } from "./tagColors";
import { classLabel } from "./teaching";

/** "first semester" -> "First semester" */
export const semesterLabel = (name) => {
  const s = String(name ?? "").trim();
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : "Unassigned semester";
};

// The seeded type names include a typo ("Theoritical"); show it spelled correctly.
const TYPE_LABELS = { "theoritical.course": "Theoretical", "practical.course": "Practical" };

// Course types are plain information, so they use the soft tag colours.
const TYPE_COLORS = { "theoritical.course": TAG_COLORS.indigo, "practical.course": TAG_COLORS.fuchsia };
const OTHER_COLORS = [TAG_COLORS.violet, TAG_COLORS.slate];

/** A course type from the API -> { id, label, description, color, backgroundColor }. */
export function toCourseType(type) {
  if (!type) return null;
  const key = type.key ?? type.name ?? "";
  const hash = [...String(key)].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  const colors = TYPE_COLORS[key] ?? OTHER_COLORS[hash % OTHER_COLORS.length];
  return {
    id: type.id ?? key,
    label: TYPE_LABELS[key] ?? type.name ?? "Course",
    description: type.description ?? null,
    ...colors,
  };
}

/**
 * The teacher's courses by semester (GET course/teacher/courses)
 * -> [{ semesterId, semester, credits, courses: Course[] }].
 */
export function toCourseGroups(groups) {
  return (Array.isArray(groups) ? groups : [])
    .map((group, i) => {
      const semester = semesterLabel(group?.semester);
      const courses = (Array.isArray(group?.courses) ? group.courses : [])
        .filter((c) => c?.id)
        .map((c) => ({
          id: c.id,
          code: c.course_code ?? "",
          title: c.course_title ?? "Untitled course",
          credit: Number(c.credit) || 0,
          description: richTextOrEmpty(c.description ?? ""),
          semester,
          types: (Array.isArray(c.types) ? c.types : []).map(toCourseType).filter(Boolean),
          // A joint course is taught to several classes together.
          joint: Boolean(c.joint_course_status),
          classes: Array.isArray(c.classes) ? c.classes : [],
          weeklyLessons: Number(c.weekly_lessons) || 0,
          branch: c.school_branch ?? null,
        }));
      return {
        semesterId: group?.semesterId || `semester-${i}`,
        semester,
        credits: courses.reduce((sum, c) => sum + c.credit, 0),
        courses,
      };
    })
    .filter((g) => g.courses.length);
}

/** Tabs: "All" + one per semester the teacher has courses in (the API sends them in order). */
export const toSemesterTabs = (groups) => [
  { id: "all", label: "All", count: groups.reduce((sum, g) => sum + g.courses.length, 0) },
  ...groups.map((g) => ({ id: g.semesterId, label: g.semester, count: g.courses.length })),
];

// Lower case without accents, so "eco" finds "Économie".
const fold = (text) =>
  String(text ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

/** Everything a teacher might type to find a course: title, code, classes, types and description. */
const searchText = (course) =>
  fold(
    [
      course.title,
      course.code,
      // "SWE 201" should find "SWE201" too.
      String(course.code ?? "").replace(/\s+/g, ""),
      ...(course.classes ?? []).map(classLabel),
      ...(course.types ?? []).map((t) => t.label),
      course.joint ? "joint" : "",
      richTextToPlain(course.description),
    ].join(" "),
  );

/**
 * Course groups narrowed to the courses that match `query`: every word of it
 * must appear in the course's title, code, classes, types or description.
 * Groups left empty are dropped and credits are recounted. A blank query
 * returns the groups unchanged.
 */
export function searchCourseGroups(groups, query) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return groups ?? [];
  return (groups ?? [])
    .map((g) => {
      const courses = g.courses.filter((course) => {
        const text = searchText(course);
        return words.every((w) => text.includes(w));
      });
      return { ...g, courses, credits: courses.reduce((sum, c) => sum + c.credit, 0) };
    })
    .filter((g) => g.courses.length);
}
