import { Skeleton } from "moti/skeleton";
import { StyleSheet, Text, View } from "react-native";
import GradeList from "../../components/exam/GradeList";
import { EmptyState, QueryError } from "../../components/ui/QueryState";
import Sheet from "../../components/ui/Sheet";
import { useExamGrades } from "../../hooks/api/exam/useExamGrades";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { examDisplayName } from "../../utils/examData";
import { markText } from "../../utils/examMarks";
import { classLabel } from "../../utils/teaching";

/** What each mark is worth in an exam. Payload: { exam }. */
export default function ExamGradesSheet({ sheetId, payload }) {
  const exam = payload?.exam ?? {};
  return (
    <Sheet id={sheetId} title="Grade scale" subtitle={[examDisplayName(exam.exam_name), classLabel(exam)].filter(Boolean).join(" · ")}>
      <Grades examId={exam.exam_id} />
    </Sheet>
  );
}

function Grades({ examId }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const { data, isError, error, refetch } = useExamGrades(examId);
  const scale = data?.data;

  if (!scale) {
    return isError ? (
      <QueryError error={error} onRetry={refetch} />
    ) : (
      <View accessibilityLabel="Loading the grade scale">
        <Skeleton colorMode={c.scheme} width="100%" height={300} radius={18} />
      </View>
    );
  }
  if (!scale.grades.length) {
    return <EmptyState title="No grades yet" message="The grades will show here once your school sets them for this exam." />;
  }
  return (
    <>
      {scale.max_score ? (
        <Text style={styles.note}>
          {scale.ca_max
            ? `Grades are for the total out of ${markText(scale.max_score)}, with the CA (${markText(scale.ca_max)}) included.`
            : `Marks are out of ${markText(scale.max_score)}.`}
        </Text>
      ) : null}
      <GradeList grades={scale.grades} />
    </>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    note: { fontFamily: "Poppins_500Medium", fontSize: 14, lineHeight: 21, color: c.textPrimary },
  });
