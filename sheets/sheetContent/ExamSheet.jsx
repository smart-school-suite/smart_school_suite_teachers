import { useRouter } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import ActionSheet, { ScrollView, SheetManager } from "react-native-actions-sheet";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSheetScrollStyle } from "../../hooks/useSheetScrollStyle";
import { CalendarLine } from "../../assets/icons/CalendarLine";
import { ClockLine } from "../../assets/icons/ClockLine";
import { BookLine } from "../../assets/icons/BookLine";
import { FlagLine } from "../../assets/icons/FlagLine";
import { Level } from "../../assets/icons/Level";
import { SchoolLine } from "../../assets/icons/SchoolLine";
import { examStatus } from "../../components/card/Exam";
import Pill from "../../components/home/Pill";
import { softTone, tagTone } from "../../theme/palette";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { examDays, examDisplayName, examKind } from "../../utils/examData";
import { timetablePath } from "../../utils/examTimetable";
import { formatDate } from "../../utils/functions";
import { branchLabel, classLabel } from "../../utils/teaching";

function DetailRow({ icon, label, value, valueColor }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.detailRow}>
      <View style={styles.detailIcon}>{icon}</View>
      <View style={{ flexShrink: 1 }}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={[styles.detailValue, valueColor && { color: valueColor }]}>{value}</Text>
      </View>
    </View>
  );
}

/**
 * Exam details drawer. Opened from an exam card with
 * SheetManager.show("exam-sheet", { payload: { exam } }), where `exam` is an
 * item of GET exam/teacher/exams. A `scheme` of "dark" in the payload
 * draws it dark, to match the page it was opened from.
 */
function ExamSheet(props) {
  return (
    <ThemeScope scheme={props?.payload?.scheme === "dark" ? "dark" : "light"}>
      <ExamSheetBody {...props} />
    </ThemeScope>
  );
}

function ExamSheetBody(props) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scrollStyle = useSheetScrollStyle(150);
  const p = props?.payload ?? {};
  const exam = p.exam ?? {};
  const examId = exam.exam_id;
  const rawStatus = examStatus(exam.start_date, exam.end_date);
  const status = rawStatus ? { ...rawStatus, ...softTone(rawStatus.color, rawStatus.backgroundColor, c) } : null;
  const baseKind = examKind(exam.exam_name, exam.exam_kind);
  const kind = { ...baseKind, ...tagTone(baseKind, c) };
  const subtitle = classLabel(exam);
  const branch = branchLabel(exam.school_branch);
  const courses = Array.isArray(exam.courses) ? exam.courses : [];
  const duties = exam.invigilation_count ?? 0;
  const length = examDays(exam.start_date, exam.end_date);
  const timetableReady = exam.timetable_created !== false;

  // Close the drawer first so it does not stay on top of the next screen.
  const openTimetable = async () => {
    if (!examId) return;
    try {
      await SheetManager.hide(props.sheetId);
    } catch {
      // The sheet may already be closed.
    }
    router.push(timetablePath(examId, baseKind.id === "resit", exam.school_branch?.id));
  };

  const iconColor = c.primaryText;

  return (
    <ActionSheet id={props.sheetId} gestureEnabled indicatorStyle={styles.handle} containerStyle={styles.container}>
      <ScrollView style={scrollStyle}>
        <View style={styles.content}>
          <View style={styles.tags}>
            <Pill label={kind.label} color={kind.color} backgroundColor={kind.backgroundColor} />
            {status ? (
              <View style={[styles.pill, { backgroundColor: status.backgroundColor }]}>
                <ClockLine width={14} height={14} color={status.color} />
                <Text style={[styles.pillText, { color: status.color }]}>{status.label}</Text>
              </View>
            ) : null}
          </View>

          <View style={{ gap: 4 }}>
            <Text style={styles.title} accessibilityRole="header">
              {examDisplayName(exam.exam_name)}
            </Text>
            {subtitle ? (
              <View style={styles.inline}>
                <Level width={16} height={16} color={c.textSecondary} />
                <Text style={styles.subtitle}>{subtitle}</Text>
              </View>
            ) : null}
          </View>

          {exam.description ? (
            <Text style={styles.description} selectable>
              {exam.description}
            </Text>
          ) : null}

          <View style={styles.details}>
            <DetailRow
              icon={<CalendarLine width={18} height={18} color={iconColor} />}
              label={length ? `Exam period · ${length}` : "Exam period"}
              value={`${formatDate(exam.start_date, true)} – ${formatDate(exam.end_date, true)}`}
            />
            <DetailRow
              icon={<CalendarLine width={18} height={18} color={iconColor} />}
              label="Timetable"
              value={timetableReady ? "Published" : "Not published yet"}
              valueColor={timetableReady ? c.okText : c.textMuted}
            />
            {branch ? (
              <DetailRow icon={<SchoolLine width={18} height={18} color={iconColor} />} label="School branch" value={branch} />
            ) : null}
            {courses.length ? (
              <DetailRow
                icon={<BookLine width={18} height={18} color={iconColor} />}
                label={courses.length === 1 ? "Your course" : "Your courses"}
                value={courses.map((x) => [x.course_code, x.course_title].filter(Boolean).join(" · ")).join("\n")}
              />
            ) : null}
            {duties ? (
              <DetailRow
                icon={<FlagLine width={18} height={18} color={iconColor} />}
                label="Invigilation"
                value={`You invigilate ${duties} ${duties === 1 ? "paper" : "papers"}`}
              />
            ) : null}
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <TouchableOpacity
          style={[styles.primaryBtn, !timetableReady && styles.btnDisabled]}
          disabled={!timetableReady}
          accessibilityRole="button"
          accessibilityState={{ disabled: !timetableReady }}
          onPress={openTimetable}
        >
          <Text style={styles.primaryText}>{timetableReady ? "View timetable" : "Timetable not published yet"}</Text>
        </TouchableOpacity>
      </View>
    </ActionSheet>
  );
}
export default ExamSheet;

const makeStyles = (c) =>
  StyleSheet.create({
  tags: { flexDirection: "row", alignItems: "center", gap: 8 },
  container: { borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: c.sheet },
  handle: { width: 44, height: 5, backgroundColor: c.border, marginTop: 10 },
  content: { paddingHorizontal: 20, paddingTop: 12, gap: 14 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
  },
  pillText: { fontFamily: "Poppins_600SemiBold", fontSize: 12, lineHeight: 16 },
  title: { fontFamily: "Poppins_700Bold", fontSize: 21, lineHeight: 29, color: c.textPrimary },
  inline: { flexDirection: "row", alignItems: "center", gap: 6 },
  subtitle: { fontFamily: "Poppins_500Medium", fontSize: 14, color: c.textSecondary, flexShrink: 1 },
  description: { fontFamily: "Poppins_400Regular", fontSize: 15, lineHeight: 24, color: c.textSecondary },
  details: {
    gap: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: c.cardMuted,
    borderWidth: 1,
    borderColor: c.border,
  },
  detailRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  detailIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: c.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  detailLabel: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.scheme === "dark" ? c.textSecondary : c.textMuted },
  detailValue: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.textPrimary },
  footer: { paddingHorizontal: 20, paddingTop: 12, gap: 10 },
  primaryBtn: {
    height: 52,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.primary,
  },
  btnDisabled: { backgroundColor: c.scheme === "dark" ? c.primarySoft : c.primaryBorder },
  primaryText: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.onPrimary },
  });
