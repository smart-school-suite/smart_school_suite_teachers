import { Pressable, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import { BookLine } from "../../assets/icons/BookLine";
import { CalendarLine } from "../../assets/icons/CalendarLine";
import { Option } from "../../assets/icons/Option";
import { useNow } from "../../hooks/useNow";
import { softTone } from "../../theme/palette";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { examDisplayName, examKind, examPeriod, paperLine } from "../../utils/examData";
import { closedNote, examSummary } from "../../utils/examMarks";
import { classLabel } from "../../utils/teaching";
import { examStatus } from "../card/Exam";
import Pill from "../home/Pill";
import { BranchLine, ClassLine, MetaLine } from "../ui/MetaLine";
import MarkProgress from "./MarkProgress";

/**
 * One exam, in short. Read in this order: which exam it is, who writes it and
 * how many of the teacher's courses and students are in it, then how far the
 * marks are. Tapping the card opens the menu of what can be done with it.
 * `showBranch` false leaves out the school when the page already says which
 * it is.
 */
export default function ExamOverviewCard({ exam, showBranch = true }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const now = useNow(60000);
  const name = examDisplayName(exam.exam_name);
  const kind = examKind(exam.exam_name, exam.exam_kind);
  const rawStatus = examStatus(exam.start_date, exam.end_date);
  const status = rawStatus ? { ...rawStatus, ...softTone(rawStatus.color, rawStatus.backgroundColor, c) } : null;
  const { courses, students, marked, total, status: marks, action } = examSummary(exam);
  const numbers = `${courses} ${courses === 1 ? "course" : "courses"} you teach · ${students} ${students === 1 ? "student" : "students"}`;
  const paper = paperLine(exam, now);
  const note = closedNote(exam) ?? (total ? null : "No students registered yet");

  return (
    <Pressable
      onPress={() => SheetManager.show("exam-action-sheet", { payload: { exam, scheme: c.scheme } })}
      accessibilityRole="button"
      accessibilityLabel={[name, classLabel(exam), numbers, note ?? `${marked} of ${total} marks entered`].join(", ")}
      accessibilityHint="Shows what you can do with this exam"
      style={({ pressed }) => [styles.card, pressed && { backgroundColor: c.pressed }]}
    >
      <View style={{ gap: 6 }}>
        <View style={styles.top}>
          <Text style={styles.eyebrow} numberOfLines={2}>
            {[kind.label, examPeriod(exam.start_date, exam.end_date)].filter(Boolean).join(" · ")}
          </Text>
          <View style={styles.corner}>
            {status ? <Pill label={status.label} color={status.color} backgroundColor={status.backgroundColor} /> : null}
            <Option width={22} height={22} color={c.textSecondary} />
          </View>
        </View>
        <Text style={styles.title} numberOfLines={2}>
          {name}
        </Text>
      </View>

      <View style={{ gap: 8 }}>
        <ClassLine classes={[exam]} />
        {showBranch ? <BranchLine branch={exam.school_branch} /> : null}
        <MetaLine Icon={BookLine} label="In this exam" value={numbers} />
        {paper?.next ? <MetaLine Icon={CalendarLine} label="Your next paper" value={`Next paper: ${paper.text}`} /> : null}
      </View>

      <View style={styles.marks}>
        {note ? <Text style={styles.note}>{note}</Text> : null}
        {!note || action ? (
          <>
            <View style={styles.between}>
              <Text style={styles.marksTitle}>{marks === "done" ? "All marks entered" : "Marks entered"}</Text>
              <Text style={[styles.count, marks === "done" && { color: c.successText }]}>
                {marked}
                <Text style={styles.of}>{` of ${total}`}</Text>
              </Text>
            </View>
            <MarkProgress marked={marked} total={total} />
          </>
        ) : null}
      </View>
    </Pressable>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    card: { gap: 16, padding: 20, borderRadius: 24, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
    top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
    corner: { flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 0, marginRight: -6 },
    eyebrow: { flexShrink: 1, fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 20, color: c.textSecondary },
    title: { fontFamily: "Poppins_700Bold", fontSize: 20, lineHeight: 28, color: c.textPrimary },
    marks: { gap: 10, paddingTop: 16, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
    between: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 12 },
    marksTitle: { flexShrink: 1, fontFamily: "Poppins_600SemiBold", fontSize: 14, lineHeight: 21, color: c.textPrimary },
    count: { fontFamily: "Poppins_700Bold", fontSize: 14, lineHeight: 21, color: c.textPrimary },
    of: { fontFamily: "Poppins_400Regular", color: c.textSecondary },
    note: { fontFamily: "Poppins_500Medium", fontSize: 14, lineHeight: 21, color: c.textSecondary },
  });
