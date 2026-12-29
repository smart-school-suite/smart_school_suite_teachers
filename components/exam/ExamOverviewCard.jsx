import { useRouter } from "expo-router";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import { CalendarLine } from "../../assets/icons/CalendarLine";
import { ClockLine } from "../../assets/icons/ClockLine";
import { Forward } from "../../assets/icons/Forward";
import { BookLine } from "../../assets/icons/BookLine";
import { Option } from "../../assets/icons/Option";
import { softTone, tagTone } from "../../theme/palette";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { examDays, examDisplayName, examKind, examPeriod } from "../../utils/examData";
import { timetablePath } from "../../utils/examTimetable";
import Pill from "../home/Pill";
import { BranchLine, ClassLine } from "../ui/MetaLine";
import { TAG_COLORS } from "../../utils/tagColors";
import { examStatus } from "../card/Exam";

/**
 * One exam on the Exams screen: the class that writes it, the school branch it
 * is at, when it is, which of the teacher's courses are in it and how many
 * papers they invigilate. Its one button opens the timetable once that is
 * published. Tapping the rest of the card opens the exam's details.
 */
export default function ExamOverviewCard({ exam }) {
  const router = useRouter();
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const name = examDisplayName(exam.exam_name);
  const kindBase = examKind(exam.exam_name, exam.exam_kind);
  const kind = { ...kindBase, ...tagTone(kindBase, c) };
  const rawStatus = examStatus(exam.start_date, exam.end_date);
  const status = rawStatus ? { ...rawStatus, ...softTone(rawStatus.color, rawStatus.backgroundColor, c) } : null;
  const period = examPeriod(exam.start_date, exam.end_date);
  const days = examDays(exam.start_date, exam.end_date);
  const resit = kindBase.id === "resit";
  const ready = exam.timetable_created !== false;
  const codes = (exam.courses ?? []).map((x) => x.course_code || x.course_title).filter(Boolean);
  const duties = exam.invigilation_count ?? 0;
  const mutedText = c.scheme === "dark" ? c.textSecondary : c.textMuted;
  const openDetails = () => SheetManager.show("exam-sheet", { payload: { exam, scheme: c.scheme } });
  const openMenu = () =>
    SheetManager.show("exam-action-sheet", {
      payload: {
        exam,
        examId: exam.exam_id,
        examName: name,
        timetableReady: ready,
        resit,
        scheme: c.scheme,
      },
    });

  return (
    <View style={styles.card}>
      <Pressable
        onPress={openDetails}
        // A nested <button> is invalid on web; the menu and timetable are buttons.
        accessibilityRole={Platform.OS === "web" ? undefined : "button"}
        accessibilityHint="Shows the exam details"
        style={({ pressed }) => [styles.body, pressed && { opacity: 0.85 }]}
      >
        <View style={styles.top}>
          <View style={styles.tags}>
            <Pill label={kind.label} color={kind.color} backgroundColor={kind.backgroundColor} />
            {status ? (
              <Pill
                label={status.label}
                color={status.color}
                backgroundColor={status.backgroundColor}
                icon={<ClockLine width={14} height={14} color={status.color} />}
              />
            ) : null}
            {duties ? (
              <Pill label={`Invigilating ${duties} ${duties === 1 ? "paper" : "papers"}`} {...tagTone(TAG_COLORS.violet, c)} />
            ) : null}
          </View>
          <Pressable
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`Options for ${name}`}
            style={({ pressed }) => [styles.menuBtn, pressed && { backgroundColor: c.pressed }]}
            onPress={openMenu}
          >
            <Option width={22} height={22} color={c.textSecondary} />
          </Pressable>
        </View>

        <View style={{ gap: 4 }}>
          <Text style={styles.title} numberOfLines={2}>
            {name}
          </Text>
          <ClassLine classes={[exam]} />
          <BranchLine branch={exam.school_branch} />
        </View>

        {period ? (
          <View style={styles.inline}>
            <CalendarLine width={16} height={16} color={c.textSecondary} />
            <Text style={styles.period} numberOfLines={1}>
              {period}
              {days ? <Text style={styles.days}>{`  ·  ${days}`}</Text> : null}
            </Text>
          </View>
        ) : null}
        {codes.length ? (
          <View style={styles.inline} accessible accessibilityLabel={`Your courses: ${codes.join(", ")}`}>
            <BookLine width={16} height={16} color={c.textSecondary} />
            <Text style={styles.subtitle} numberOfLines={1}>
              {`${codes.length === 1 ? "Your course" : "Your courses"}: ${codes.join(", ")}`}
            </Text>
          </View>
        ) : null}
      </Pressable>

      <View style={styles.footer}>
        {ready ? (
          <Pressable
            onPress={() => router.push(timetablePath(exam.exam_id, resit))}
            accessibilityRole="button"
            accessibilityLabel={`View the timetable for ${name}`}
            style={({ pressed }) => [styles.cta, pressed && styles.ctaPressed]}
          >
            <CalendarLine width={20} height={20} color={c.onPrimary} />
            <Text style={styles.ctaText}>View timetable</Text>
            <Forward width={16} height={16} color={c.onPrimary} />
          </Pressable>
        ) : (
          <View style={styles.pending} accessibilityLabel="Timetable not published yet">
            <ClockLine width={16} height={16} color={mutedText} />
            <Text style={[styles.pendingText, { color: mutedText }]}>Timetable not published yet</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    card: {
      backgroundColor: c.card,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.border,
      overflow: "hidden",
    },
    body: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 16, gap: 12 },
    top: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
    tags: { flex: 1, flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 },
    menuBtn: { width: 32, height: 32, marginTop: -2, marginRight: -6, borderRadius: 16, alignItems: "center", justifyContent: "center" },
    title: { fontFamily: "Poppins_700Bold", fontSize: 18, lineHeight: 26, color: c.textPrimary },
    inline: { flexDirection: "row", alignItems: "center", gap: 6 },
    subtitle: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.textSecondary, flexShrink: 1 },
    period: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.textPrimary, flexShrink: 1 },
    days: { fontFamily: "Poppins_500Medium", color: c.scheme === "dark" ? c.textSecondary : c.textMuted },
    footer: { paddingHorizontal: 16, paddingBottom: 16 },
    cta: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      minHeight: 48,
      borderRadius: 14,
      backgroundColor: c.primary,
    },
    ctaPressed: { backgroundColor: c.primaryPressed },
    ctaText: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.onPrimary },
    pending: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      minHeight: 40,
      borderRadius: 14,
      borderWidth: 1,
      borderStyle: "dashed",
      borderColor: c.border,
    },
    pendingText: { fontFamily: "Poppins_500Medium", fontSize: 13 },
  });
