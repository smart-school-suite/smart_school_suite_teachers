import { StyleSheet, Text, View } from "react-native";
import { useSelector } from "react-redux";
import Sheet from "../../components/ui/Sheet";
import { useTeacherExams } from "../../hooks/api/exam/useTeacherExams";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { examDisplayName, examPeriod, paperLine, toExamGroups } from "../../utils/examData";
import { markText } from "../../utils/examMarks";
import { branchLabel, classLabel } from "../../utils/teaching";

/**
 * What a mark sheet is for: its course, class, school and dates, what the
 * marks are out of, and the school's grades. Payload: { examId, sheet }.
 */
export default function MarkDetailsSheet({ sheetId, payload }) {
  const { examId, sheet } = payload ?? {};
  return (
    <Sheet id={sheetId} title={sheet?.course?.course_title || sheet?.course?.course_code} subtitle={examDisplayName(sheet?.exam_name)}>
      <Details examId={examId} sheet={sheet} />
    </Sheet>
  );
}

function Details({ examId, sheet }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  // The dates and the school come with the list of exams.
  const teacherId = useSelector((state) => state.auth.user?.id);
  const { data } = useTeacherExams(teacherId);
  const exam = toExamGroups(data?.data).flatMap((group) => group.exams).find((item) => item.exam_id === examId);
  const course = exam?.courses?.find((item) => item.id === sheet.course.id);
  const paper = course ? paperLine({ courses: [course] }, new Date()) : null;
  const isExam = sheet.ca_max !== null;
  const rows = [
    ["Course code", sheet.course.course_code],
    ["Class", classLabel(sheet.class)],
    ["School", branchLabel(exam?.school_branch)],
    ["Dates", exam ? examPeriod(exam.start_date, exam.end_date) : null],
    ["Paper", paper?.text],
    ["Students", String(sheet.candidates.length)],
    ["Marked out of", isExam ? `${markText(sheet.max_mark)}, plus the CA out of ${markText(sheet.ca_max)}` : markText(sheet.max_mark)],
  ].filter(([, value]) => value);

  return (
    <>
      <View style={{ gap: 12 }}>
        {rows.map(([label, value]) => (
          <View key={label} style={styles.row} accessible accessibilityLabel={`${label}: ${value}`}>
            <Text style={styles.label}>{label}</Text>
            <Text style={styles.value}>{value}</Text>
          </View>
        ))}
      </View>
      {sheet.grades.length ? (
        <View style={{ gap: 10, paddingTop: 8 }}>
          <Text style={styles.heading} accessibilityRole="header">
            {`Grades, out of ${markText(sheet.total_max)}`}
          </Text>
          <View style={styles.grades}>
            {sheet.grades.map((grade, i) => {
              const failed = grade.result === "failed";
              const points = Number(grade.grade_points) || 0;
              return (
                <View key={`${grade.letter_grade}-${i}`} style={[styles.grade, i > 0 && styles.divider]} accessible>
                  <Text style={[styles.letter, { color: failed ? c.dangerStrong : c.successText }]}>{grade.letter_grade || "–"}</Text>
                  <Text style={styles.range}>{`${markText(grade.minimum_score)} – ${markText(grade.maximum_score)}`}</Text>
                  <Text style={styles.points}>{`${failed ? "Failed" : "Passed"} · ${points} ${points === 1 ? "point" : "points"}`}</Text>
                </View>
              );
            })}
          </View>
        </View>
      ) : null}
    </>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    row: { flexDirection: "row", gap: 16 },
    label: { width: 104, fontFamily: "Poppins_400Regular", fontSize: 14, lineHeight: 21, color: c.textSecondary },
    value: { flex: 1, fontFamily: "Poppins_600SemiBold", fontSize: 14, lineHeight: 21, color: c.textPrimary },
    heading: { fontFamily: "Poppins_600SemiBold", fontSize: 15, lineHeight: 22, color: c.textPrimary },
    grades: { paddingHorizontal: 16, borderRadius: 18, borderWidth: 1, borderColor: c.border },
    grade: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48, paddingVertical: 10 },
    divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
    letter: { minWidth: 28, fontFamily: "Poppins_700Bold", fontSize: 17, lineHeight: 25 },
    range: { flex: 1, fontFamily: "Poppins_500Medium", fontSize: 14, lineHeight: 21, color: c.textPrimary },
    points: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 19, color: c.textSecondary },
  });
