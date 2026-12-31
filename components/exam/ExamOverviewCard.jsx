import { useRouter } from "expo-router";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import { CalendarLine } from "../../assets/icons/CalendarLine";
import { Forward } from "../../assets/icons/Forward";
import { useNow } from "../../hooks/useNow";
import { softTone } from "../../theme/palette";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { examDisplayName, examKind, examPeriod } from "../../utils/examData";
import { closedNote, examPaper, examSummary, marksPath } from "../../utils/examMarks";
import { dayKey, localDate, timetablePath } from "../../utils/examTimetable";
import { formatClock } from "../../utils/schedule";
import { classLabel } from "../../utils/teaching";
import { examStatus } from "../card/Exam";
import Pill from "../home/Pill";
import Button from "../ui/Button";
import { BranchLine, ClassLine } from "../ui/MetaLine";
import MarkProgress from "./MarkProgress";

/**
 * One exam, in short. Read in this order: which exam and who writes it, how
 * many of the teacher's courses and students are in it, how far the marks
 * are with the button to enter them, then the teacher's next paper. The
 * button opens the marks, or asks which course when there are several.
 * Tapping the card opens its details. `showBranch` false leaves out the
 * school when the page already says which it is.
 */
export default function ExamOverviewCard({ exam, showBranch = true }) {
  const router = useRouter();
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const name = examDisplayName(exam.exam_name);
  const kind = examKind(exam.exam_name, exam.exam_kind);
  const rawStatus = examStatus(exam.start_date, exam.end_date);
  const status = rawStatus ? { ...rawStatus, ...softTone(rawStatus.color, rawStatus.backgroundColor, c) } : null;
  const summary = examSummary(exam);
  const { courses, students, marked, total, action } = summary;

  const openMarks = () =>
    courses === 1
      ? router.push(marksPath(exam.exam_id, exam.courses[0].id))
      : SheetManager.show("exam-courses-sheet", { payload: { exam } });

  return (
    <Pressable
      onPress={() => SheetManager.show("exam-sheet", { payload: { exam, scheme: c.scheme } })}
      // A nested <button> is invalid on web.
      accessibilityRole={Platform.OS === "web" ? undefined : "button"}
      accessibilityLabel={`${name}, ${classLabel(exam)}, ${courses} ${courses === 1 ? "course" : "courses"} you teach, ${students} ${students === 1 ? "student" : "students"}`}
      accessibilityHint="Shows the exam details"
      style={({ pressed }) => [styles.card, pressed && { backgroundColor: c.pressed }]}
    >
      <View style={{ gap: 8 }}>
        <View style={styles.top}>
          <Text style={styles.eyebrow} numberOfLines={2}>
            {[kind.label, examPeriod(exam.start_date, exam.end_date)].filter(Boolean).join(" · ")}
          </Text>
          {status ? <Pill label={status.label} color={status.color} backgroundColor={status.backgroundColor} style={{ flexShrink: 0 }} /> : null}
        </View>
        <Text style={styles.title} numberOfLines={2}>
          {name}
        </Text>
        <View style={{ gap: 6 }}>
          <ClassLine classes={[exam]} />
          {showBranch ? <BranchLine branch={exam.school_branch} /> : null}
        </View>
      </View>

      <View style={styles.stats}>
        <Stat value={courses} label={courses === 1 ? "Course you teach" : "Courses you teach"} />
        <Stat value={students} label={students === 1 ? "Student" : "Students"} divided />
      </View>

      <Marks exam={exam} marked={marked} total={total} action={action} status={summary.status} onPress={openMarks} />

      <Paper exam={exam} onPress={() => router.push(timetablePath(exam.exam_id, kind.id === "resit", exam.school_branch?.id))} />
    </Pressable>
  );
}

function Stat({ value, label, divided }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={[styles.stat, divided && styles.divided]}>
      <Text style={styles.statValue}>{Number(value).toLocaleString("en-GB")}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

/** How far the marks are, and the button for them. Or why there is nothing to do. */
function Marks({ exam, marked, total, status, action, onPress }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const note = closedNote(exam) ?? (total ? null : "No students registered yet");
  return (
    <View style={{ gap: 16 }}>
      {note ? <Text style={styles.note}>{note}</Text> : null}
      {!note || action ? (
        <View style={{ gap: 10 }} accessible accessibilityLabel={`${marked} of ${total} marks entered`}>
          <View style={styles.between}>
            <Text style={styles.rowTitle}>{status === "done" ? "All marks entered" : "Marks entered"}</Text>
            <Text style={[styles.count, status === "done" && { color: c.successText }]}>
              {marked}
              <Text style={styles.of}>{` of ${total}`}</Text>
            </Text>
          </View>
          <MarkProgress marked={marked} total={total} />
        </View>
      ) : null}
      {action ? <Button small label={action} kind={status === "todo" || status === "started" ? "primary" : "soft"} onPress={onPress} /> : null}
    </View>
  );
}

/** When the teacher's next paper is, and the way to the timetable. */
function Paper({ exam, onPress }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const now = useNow(60000);
  const clock = [now.getHours(), now.getMinutes()].map((n) => String(n).padStart(2, "0")).join(":");
  const found = examPaper(exam, `${dayKey(now)} ${clock}`);
  const ready = exam.timetable_created !== false;
  const at = found ? localDate(found.paper.date, found.paper.start_time ?? undefined) : null;
  const value = !ready
    ? "Not published yet"
    : at
      ? [
          at.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }),
          found.paper.start_time ? formatClock(at) : null,
          found.paper.halls?.[0],
        ]
          .filter(Boolean)
          .join(" · ")
      : "View timetable";
  const label = !ready || !at ? "Exam timetable" : found.next ? "Your next paper" : "Your last paper";

  const body = (
    <>
      <CalendarLine width={20} height={20} color={ready ? c.primaryText : c.textMuted} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.label}>{label}</Text>
        <Text style={[styles.rowTitle, !ready && { color: c.textSecondary }]}>{value}</Text>
      </View>
      {ready ? <Forward width={18} height={18} color={c.textSecondary} /> : null}
    </>
  );
  if (!ready) return <View style={styles.paper}>{body}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}. Opens the timetable`}
      style={({ pressed }) => [styles.paper, pressed && { opacity: 0.6 }]}
    >
      {body}
    </Pressable>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    card: { gap: 22, padding: 20, borderRadius: 24, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
    top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
    eyebrow: { flexShrink: 1, fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 20, color: c.textSecondary },
    title: { fontFamily: "Poppins_700Bold", fontSize: 20, lineHeight: 28, color: c.textPrimary },
    stats: { flexDirection: "row", paddingTop: 20, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
    stat: { flex: 1, minWidth: 0 },
    divided: { paddingLeft: 20, borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: c.border },
    statValue: { fontFamily: "Poppins_700Bold", fontSize: 22, lineHeight: 30, color: c.textPrimary },
    label: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 19, color: c.textSecondary },
    between: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 12 },
    rowTitle: { flexShrink: 1, fontFamily: "Poppins_600SemiBold", fontSize: 14, lineHeight: 21, color: c.textPrimary },
    count: { fontFamily: "Poppins_700Bold", fontSize: 14, lineHeight: 21, color: c.textPrimary },
    of: { fontFamily: "Poppins_400Regular", color: c.textSecondary },
    note: { fontFamily: "Poppins_500Medium", fontSize: 14, lineHeight: 21, color: c.textSecondary },
    paper: { flexDirection: "row", alignItems: "center", gap: 12, paddingTop: 18, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
  });
