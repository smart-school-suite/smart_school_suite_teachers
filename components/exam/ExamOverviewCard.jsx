import { useRouter } from "expo-router";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import { CalendarLine } from "../../assets/icons/CalendarLine";
import { Forward } from "../../assets/icons/Forward";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { examDisplayName, examKind, examPeriod } from "../../utils/examData";
import { closedNote, courseMarks, marksPath } from "../../utils/examMarks";
import { localDate, timetablePath } from "../../utils/examTimetable";
import { formatClock } from "../../utils/schedule";
import { classLabel } from "../../utils/teaching";
import { BranchLine } from "../ui/MetaLine";

/**
 * One exam. Read in this order: the class that writes it, which exam it is,
 * then each of the teacher's courses in it with the marks still to enter and
 * the button to enter them. The timetable is a quiet line at the foot.
 * Tapping the card opens its details. `showBranch` false leaves out the
 * school when the page already says which it is.
 */
export default function ExamOverviewCard({ exam, showBranch = true }) {
  const router = useRouter();
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const name = examDisplayName(exam.exam_name);
  const kind = examKind(exam.exam_name, exam.exam_kind);
  const courses = exam.courses ?? [];
  const note = closedNote(exam);

  return (
    <Pressable
      onPress={() => SheetManager.show("exam-sheet", { payload: { exam, scheme: c.scheme } })}
      // A nested <button> is invalid on web.
      accessibilityRole={Platform.OS === "web" ? undefined : "button"}
      accessibilityLabel={`${name}, ${classLabel(exam)}`}
      accessibilityHint="Shows the exam details"
      style={({ pressed }) => [styles.card, pressed && { backgroundColor: c.pressed }]}
    >
      <View style={{ gap: 4 }}>
        <Text style={styles.eyebrow} numberOfLines={1}>
          {[kind.label, examPeriod(exam.start_date, exam.end_date)].filter(Boolean).join(" · ")}
        </Text>
        <Text style={styles.title} numberOfLines={2}>
          {name}
        </Text>
        <Text style={styles.meta} numberOfLines={2}>
          {classLabel(exam)}
        </Text>
        {showBranch ? <BranchLine branch={exam.school_branch} /> : null}
      </View>

      <View style={!note && { marginBottom: -14 }}>
        {courses.map((course) => (
          <CourseRow key={course.id} exam={exam} course={course} onOpen={() => router.push(marksPath(exam.exam_id, course.id))} />
        ))}
        {note ? <Text style={styles.note}>{note}</Text> : null}
      </View>

      <Timetable exam={exam} onPress={() => router.push(timetablePath(exam.exam_id, kind.id === "resit", exam.school_branch?.id))} />
    </Pressable>
  );
}

function CourseRow({ exam, course, onOpen }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const { status, marked, total, hint, action } = courseMarks(exam, course);
  const filled = status === "todo" || status === "started";
  const title = course.course_title || course.course_code;

  return (
    <View style={styles.course}>
      <View style={styles.copy} accessible accessibilityLabel={[title, course.course_code, hint].filter(Boolean).join(", ")}>
        <Text style={styles.courseTitle} numberOfLines={2}>
          {title}
        </Text>
        <Text style={[styles.hint, status === "done" && { color: c.successText }]}>{hint ?? course.course_code}</Text>
        {status === "started" ? (
          <View style={styles.track}>
            <View style={[styles.bar, { width: `${(marked / total) * 100}%` }]} />
          </View>
        ) : null}
      </View>
      {action ? (
        <Pressable
          onPress={onOpen}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={`${action}, ${title}`}
          style={({ pressed }) => [styles.button, filled ? styles.filled : styles.soft, pressed && { opacity: 0.8 }]}
        >
          <Text style={[styles.buttonText, { color: filled ? c.onPrimary : c.primaryText }]} maxFontSizeMultiplier={1.3}>
            {action}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** When the teacher's papers are written, and the way to the timetable. */
function Timetable({ exam, onPress }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const papers = (exam.courses ?? []).map((course) => course.paper).filter((paper) => localDate(paper?.date));
  if (exam.timetable_created === false) {
    return (
      <View style={styles.timetable}>
        <CalendarLine width={18} height={18} color={c.textMuted} />
        <Text style={styles.timetableText}>Timetable not published yet</Text>
      </View>
    );
  }
  const [paper] = papers;
  const at = paper ? localDate(paper.date, paper.start_time ?? "") : null;
  const when =
    papers.length === 1
      ? [
          localDate(paper.date).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }),
          at ? formatClock(at) : null,
          paper.halls?.[0],
        ]
          .filter(Boolean)
          .join(" · ")
      : "Your exam timetable";
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={`Timetable: ${when}`}
      style={({ pressed }) => [styles.timetable, pressed && { opacity: 0.6 }]}
    >
      <CalendarLine width={18} height={18} color={c.primaryText} />
      <Text style={[styles.timetableText, { color: c.primaryText }]} numberOfLines={1}>
        {when}
      </Text>
      <Forward width={16} height={16} color={c.primaryText} />
    </Pressable>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    card: { gap: 14, padding: 20, borderRadius: 24, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
    eyebrow: { fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 20, color: c.textSecondary },
    title: { fontFamily: "Poppins_700Bold", fontSize: 19, lineHeight: 27, color: c.textPrimary },
    meta: { fontFamily: "Poppins_500Medium", fontSize: 14, lineHeight: 21, color: c.textSecondary },
    course: {
      flexDirection: "row",
      // On a small phone, or with large text, the button takes a line of its own.
      flexWrap: "wrap",
      alignItems: "center",
      gap: 12,
      paddingVertical: 14,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: c.border,
    },
    copy: { flexGrow: 1000, flexShrink: 1, flexBasis: 170, minWidth: 0, gap: 2 },
    courseTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 15, lineHeight: 22, color: c.textPrimary },
    hint: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 19, color: c.textSecondary },
    track: { height: 4, marginTop: 6, borderRadius: 2, overflow: "hidden", backgroundColor: c.primaryTrack },
    bar: { height: 4, borderRadius: 2, backgroundColor: c.primary },
    button: { flexGrow: 1, flexShrink: 0, minHeight: 44, paddingHorizontal: 18, borderRadius: 22, alignItems: "center", justifyContent: "center" },
    filled: { backgroundColor: c.primary },
    soft: { backgroundColor: c.primarySoft },
    buttonText: { fontFamily: "Poppins_600SemiBold", fontSize: 14 },
    note: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 19, color: c.textSecondary },
    timetable: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 32, paddingTop: 14, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
    timetableText: { flexShrink: 1, fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 19, color: c.textSecondary },
  });
