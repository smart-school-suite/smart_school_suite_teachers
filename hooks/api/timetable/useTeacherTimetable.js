import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { getTeacherTimetable } from "../../../services/timetable";
import { toExamPapers } from "../../../utils/examTimetable";
import { toSemester, toWeekAgenda } from "../../../utils/scheduleData";

/**
 * The signed-in teacher's timetable. Next to the query's own fields:
 * `semester` (toSemester, or null when there is none), `semesterId`,
 * `published`, and `agenda` for utils/teaching.js dutiesOn:
 * { week, papers, examPeriods }.
 */
export const useTeacherTimetable = (teacherId) => {
  const query = useQuery({
    queryKey: ["timetable", teacherId, "current"],
    queryFn: getTeacherTimetable,
    enabled: !!teacherId,
  });
  const payload = query.data?.data;
  const parsed = useMemo(
    () => ({
      semester: payload?.school_semester ? toSemester(payload.school_semester) : null,
      semesterId: payload?.school_semester?.id ?? "semester",
      published: Boolean(payload?.timetable),
      agenda: {
        week: toWeekAgenda(payload?.timetable),
        papers: toExamPapers(payload?.papers),
        examPeriods: payload?.exam_periods ?? [],
      },
    }),
    [payload],
  );
  return { ...query, ...parsed };
};
