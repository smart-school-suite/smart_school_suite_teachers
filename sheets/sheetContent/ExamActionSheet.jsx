import { CalendarLine } from "@/assets/icons/CalendarLine";
import { useRouter } from "expo-router";
import Award from "lucide-react-native/icons/award";
import { Pressable, StyleSheet, Text, View } from "react-native";
import ActionSheet, { ScrollView, SheetManager } from "react-native-actions-sheet";
import { useSheetPadding, useSheetScrollStyle } from "../../hooks/useSheetScrollStyle";
import { ExamLine } from "../../assets/icons/ExamLine";
import { Forward } from "../../assets/icons/Forward";
import { InfoLine } from "../../assets/icons/InfoLine";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { SHEET_MOTION } from "../../constants/motion";
import { examDisplayName, examKind, paperLine } from "../../utils/examData";
import { closedNote, examSummary, marksPath } from "../../utils/examMarks";
import { timetablePath } from "../../utils/examTimetable";
import { classLabel } from "../../utils/teaching";

/**
 * What a teacher can do with an exam, opened from its card. Payload:
 * { exam, scheme }, `exam` being an item of GET exam/teacher/exams. A
 * `scheme` of "dark" matches the page it was opened from.
 */
function ExamActionSheet(props) {
  return (
    <ThemeScope scheme={props?.payload?.scheme === "dark" ? "dark" : "light"}>
      <ExamActionSheetBody {...props} />
    </ThemeScope>
  );
}

function ExamActionSheetBody(props) {
  const router = useRouter();
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const { exam = {}, scheme } = props?.payload ?? {};
  const resit = examKind(exam.exam_name, exam.exam_kind).id === "resit";
  const timetableReady = exam.timetable_created !== false;
  const { courses, marked, total, action, status } = examSummary(exam);
  const paper = paperLine(exam, new Date());
  const padding = useSheetPadding();
  const scrollStyle = useSheetScrollStyle(0);
  const muted = c.scheme === "dark" ? c.textSecondary : c.textMuted;
  // Close the sheet first so it does not stay on top of what opens next.
  const closeThen = async (next) => {
    await SheetManager.hide(props.sheetId).catch(() => {});
    // hide() resolves just before this sheet unmounts; another sheet shown in
    // that moment would open inside this one and vanish with it.
    setTimeout(next, 60);
  };
  const actions = [
    {
      label: action ?? "Evaluate students",
      Icon: ExamLine,
      main: status === "todo" || status === "started",
      note: action ? `${marked} of ${total} marks entered` : (closedNote(exam) ?? "No students registered yet"),
      disabled: !action,
      // Several courses: ask which one.
      onPress: () =>
        courses === 1
          ? router.push(marksPath(exam.exam_id, exam.courses[0].id))
          : SheetManager.show("exam-courses-sheet", { payload: { exam } }),
    },
    {
      label: "View course schedule",
      Icon: CalendarLine,
      note: !timetableReady
        ? "Timetable not published yet"
        : paper
          ? `${paper.next ? "Next" : "Last"} paper: ${paper.text}`
          : "Dates, times and halls of your papers",
      disabled: !timetableReady,
      onPress: () => router.push(timetablePath(exam.exam_id, resit, exam.school_branch?.id)),
    },
    {
      label: "View grade scale",
      Icon: Award,
      note: "What each mark is worth",
      onPress: () => SheetManager.show("exam-grades-sheet", { payload: { exam } }),
    },
    {
      label: "View exam details",
      Icon: InfoLine,
      note: "Class, dates and your courses",
      onPress: () => SheetManager.show("exam-sheet", { payload: { exam, scheme } }),
    },
  ];
  return (
    <ActionSheet gestureEnabled containerStyle={styles.container} indicatorStyle={styles.handle} id={props.sheetId} {...SHEET_MOTION}>
      <ScrollView style={scrollStyle} contentContainerStyle={[styles.content, padding.end]}>
        <View style={styles.heading}>
          <Text style={styles.title} accessibilityRole="header">
            {examDisplayName(exam.exam_name)}
          </Text>
          <Text style={styles.subtitle}>{classLabel(exam)}</Text>
        </View>
        <View accessibilityRole="menu">
          {actions.map(({ label, Icon, note, main, disabled, onPress }, i) => (
            <Pressable
              key={label}
              disabled={disabled}
              onPress={disabled ? undefined : () => closeThen(onPress)}
              accessibilityRole="menuitem"
              accessibilityState={{ disabled: !!disabled }}
              accessibilityLabel={`${label}, ${note}`}
              style={({ pressed }) => [
                styles.row,
                // Dark text colours sit close together, so an unavailable row
                // is dimmed as a whole to read as unavailable.
                disabled && c.scheme === "dark" && styles.rowDisabledDark,
                pressed && !disabled && { backgroundColor: c.pressed },
              ]}
            >
              <View style={[styles.icon, main && { backgroundColor: c.primary }, disabled && styles.dim]}>
                <Icon width={22} height={22} color={disabled ? muted : main ? c.onPrimary : c.primaryText} />
              </View>
              <View style={[styles.text, i < actions.length - 1 && styles.divider]}>
                <View style={styles.textCol}>
                  <Text style={[styles.label, disabled && { color: muted }]}>{label}</Text>
                  <Text style={[styles.note, { color: muted }]}>{note}</Text>
                </View>
                {disabled ? null : <Forward width={16} height={16} color={muted} />}
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </ActionSheet>
  );
}
export default ExamActionSheet;

const makeStyles = (c) =>
  StyleSheet.create({
    container: { height: "auto", borderTopLeftRadius: 20, borderTopRightRadius: 20, backgroundColor: c.sheet },
    // Only recoloured: the default handle is light grey, which glares on a dark sheet.
    handle: c.scheme === "dark" ? { backgroundColor: c.border } : undefined,
    content: { paddingTop: 12 },
    heading: { paddingHorizontal: 20, paddingBottom: 10, gap: 2 },
    title: { fontFamily: "Poppins_700Bold", fontSize: 20, lineHeight: 28, color: c.textPrimary },
    subtitle: { fontFamily: "Poppins_400Regular", fontSize: 14, lineHeight: 21, color: c.textSecondary },
    row: { flexDirection: "row", alignItems: "center", gap: 14, paddingLeft: 20 },
    rowDisabledDark: { opacity: 0.5 },
    icon: { flexShrink: 0, width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: c.primarySoft },
    dim: { opacity: 0.7 },
    text: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 16, paddingRight: 20 },
    divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
    textCol: { flex: 1, gap: 2 },
    label: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.textPrimary },
    note: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 19 },
  });
