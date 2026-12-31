import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import { Forward } from "../../assets/icons/Forward";
import MarkProgress from "../../components/exam/MarkProgress";
import Sheet from "../../components/ui/Sheet";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { examDisplayName } from "../../utils/examData";
import { courseMarks, marksPath } from "../../utils/examMarks";
import { classLabel } from "../../utils/teaching";

/** Which of the teacher's courses in an exam to open the marks of. Payload: { exam }. */
export default function ExamCoursesSheet({ sheetId, payload }) {
  const router = useRouter();
  const exam = payload?.exam ?? {};
  // Close first, so the sheet does not stay on top of the next screen.
  const open = async (course) => {
    await SheetManager.hide(sheetId);
    router.push(marksPath(exam.exam_id, course.id));
  };
  return (
    <Sheet
      id={sheetId}
      title="Choose a course"
      subtitle={[examDisplayName(exam.exam_name), classLabel(exam)].filter(Boolean).join(" · ")}
    >
      <View style={{ gap: 12 }}>
        {(exam.courses ?? []).map((course) => (
          <CourseRow key={course.id} exam={exam} course={course} onPress={() => open(course)} />
        ))}
      </View>
    </Sheet>
  );
}

function CourseRow({ exam, course, onPress }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const { status, marked, total, hint, action } = courseMarks(exam, course);
  const title = course.course_title || course.course_code;
  const text = hint ?? "No marks entered";
  return (
    <Pressable
      onPress={onPress}
      disabled={!action}
      accessibilityRole="button"
      accessibilityLabel={[title, course.course_code, text, action].filter(Boolean).join(", ")}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: c.pressed }]}
    >
      <View style={{ flex: 1, minWidth: 0, gap: 10 }}>
        <View style={{ gap: 2 }}>
          <Text style={styles.title} numberOfLines={2}>
            {title}
          </Text>
          <Text style={[styles.hint, status === "done" && { color: c.successText }]}>{text}</Text>
        </View>
        {total ? <MarkProgress marked={marked} total={total} /> : null}
      </View>
      {action ? <Forward width={20} height={20} color={c.textSecondary} /> : null}
    </Pressable>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center", gap: 16, padding: 16, borderRadius: 18, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
    title: { fontFamily: "Poppins_600SemiBold", fontSize: 15, lineHeight: 22, color: c.textPrimary },
    hint: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 19, color: c.textSecondary },
  });
