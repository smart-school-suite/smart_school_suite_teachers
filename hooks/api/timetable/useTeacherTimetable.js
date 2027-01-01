import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { getTeacherSchedule } from "../../../services/timetable";
import { toExamPapers } from "../../../utils/examTimetable";
import { toSemester, toWeekAgenda } from "../../../utils/scheduleData";
import { EVERYTHING, missingIn, oneSemester, scheduleIn, settle, toRows } from "../../../utils/scheduleScope";

/**
 * The signed-in teacher's timetable at every school, or within `wanted`
 * (see utils/scheduleScope.js). Next to the query's own fields:
 * `allRows` (every class and semester, to choose from), `scope` (what is left
 * of `wanted`), `rows` (those shown), `semester` (the calendar they cover, see
 * toSemester, or null when there is nothing), `published`, `missing` (what can't be
 * shown yet and why, see missingIn), and `agenda` for utils/teaching.js dutiesOn.
 */
export const useTeacherTimetable = (teacherId, wanted = EVERYTHING) => {
  const query = useQuery({
    queryKey: ["timetable", teacherId, "schedule"],
    queryFn: getTeacherSchedule,
    enabled: !!teacherId,
  });
  const payload = query.data?.data;
  const allRows = useMemo(() => toRows(payload), [payload]);
  const { schoolId, classId, semesterKey } = settle(allRows, wanted);
  const parsed = useMemo(() => {
    const scope = { schoolId, classId, semesterKey };
    const shown = scheduleIn(payload, allRows, scope);
    return {
      scope,
      rows: shown.rows,
      published: shown.published,
      missing: missingIn(payload, allRows, scope),
      semester:
        shown.rows.length || shown.papers.length
          ? toSemester({ start_date: shown.start, end_date: shown.end, semester: { name: oneSemester(shown.rows) } })
          : null,
      agenda: {
        week: toWeekAgenda(shown.timetable),
        papers: toExamPapers(shown.papers),
        examPeriods: shown.examPeriods,
        classId,
      },
    };
  }, [payload, allRows, schoolId, classId, semesterKey]);
  return { ...query, allRows, ...parsed };
};
