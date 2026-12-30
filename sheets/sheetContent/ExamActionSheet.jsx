import { CalendarLine } from "@/assets/icons/CalendarLine";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import ActionSheet, { ScrollView, SheetManager } from "react-native-actions-sheet";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSheetScrollStyle } from "../../hooks/useSheetScrollStyle";
import { Forward } from "../../assets/icons/Forward";
import { InfoLine } from "../../assets/icons/InfoLine";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { timetablePath } from "../../utils/examTimetable";

/**
 * An exam's options, opened from its card's "⋯" button. The payload has the
 * `exam` itself, its name (`examName`), whether its timetable is out
 * (`timetableReady`) and whether it is a `resit`. A `scheme` of "dark" matches
 * the page it was opened from.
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
  const { exam, examId, examName, timetableReady = true, resit = false, scheme } = props?.payload ?? {};
  const insets = useSafeAreaInsets();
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
      label: resit ? "Resit timetable" : "Exam timetable",
      Icon: CalendarLine,
      note: timetableReady ? "See dates, times and halls" : "Not published yet",
      disabled: !timetableReady,
      onPress: () => router.push(timetablePath(examId, resit, exam?.school_branch?.id)),
    },
    {
      label: "Exam details",
      Icon: InfoLine,
      note: "Its class, dates and your courses",
      onPress: () => SheetManager.show("exam-sheet", { payload: { exam, scheme } }),
    },
  ];
  return (
    <ActionSheet gestureEnabled containerStyle={styles.container} indicatorStyle={styles.handle} id={props.sheetId}>
      <ScrollView style={scrollStyle} contentContainerStyle={[styles.content, { paddingBottom: 24 + insets.bottom }]}>
        {examName ? (
          <Text style={styles.heading} numberOfLines={1} accessibilityRole="header">
            {examName}
          </Text>
        ) : null}
        <View accessibilityRole="menu">
          {actions.map(({ label, Icon, note, disabled, onPress }, i) => (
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
              <View style={[styles.icon, disabled && styles.dim]}>
                <Icon width={22} height={22} color={disabled ? muted : c.textPrimary} />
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
    content: { paddingTop: 12, paddingBottom: 24 },
    heading: {
      paddingHorizontal: 20,
      paddingBottom: 8,
      fontFamily: "Poppins_600SemiBold",
      fontSize: 15,
      color: c.scheme === "dark" ? c.textSecondary : c.textMuted,
    },
    row: { flexDirection: "row", alignItems: "center", gap: 14, paddingLeft: 20 },
    rowDisabledDark: { opacity: 0.5 },
    icon: { flexShrink: 0 },
    dim: { opacity: 0.7 },
    text: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 14, paddingRight: 20 },
    divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
    textCol: { flex: 1, gap: 2 },
    label: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.textPrimary },
    note: { fontFamily: "Poppins_500Medium", fontSize: 12 },
  });
