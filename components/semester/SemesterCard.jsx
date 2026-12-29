import CalendarClock from "lucide-react-native/icons/calendar-clock";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Forward } from "../../assets/icons/Forward";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { timesSummary } from "../../utils/preferredTimes";
import { dateRange, semesterProgressLine, semesterStatusLabel } from "../../utils/semesterData";
import Pill from "../home/Pill";
import Button from "../ui/Button";

/** Green while running, blue before, neutral once over. */
export function StatusPill({ semester }) {
  const c = useColors();
  const tone = { ongoing: [c.successText, c.successSoft], upcoming: [c.primaryText, c.primarySoft] }[semester.status] ?? [
    c.textSecondary,
    c.chip,
  ];
  return <Pill label={semesterStatusLabel(semester)} color={tone[0]} backgroundColor={tone[1]} />;
}

/** One class's semester. Its preferred times, when they matter, are one tap away. */
export default function SemesterCard({ semester, onPress, onTimes }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const progress = semesterProgressLine(semester);
  const summary = timesSummary(semester.preferred.times);
  const open = semester.preferred.status === "open";
  return (
    <View style={styles.card}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${semester.title}, ${semester.name}, ${semesterStatusLabel(semester)}`}
        style={({ pressed }) => [styles.top, pressed && { backgroundColor: c.pressed }]}
      >
        <View style={styles.titleRow}>
          <Text style={styles.title}>{semester.specialty}</Text>
          <StatusPill semester={semester} />
        </View>
        <Text style={styles.meta}>{[semester.level, semester.name, semester.schoolYear].filter(Boolean).join(" · ")}</Text>
        {progress ? (
          <View style={styles.progress}>
            <View
              style={styles.track}
              accessibilityRole="progressbar"
              accessibilityValue={{ min: 0, max: 100, now: Math.round(semester.progress * 100) }}
            >
              <View style={[styles.fill, { width: `${Math.round(semester.progress * 100)}%` }]} />
            </View>
            <Text style={styles.small}>{progress}</Text>
          </View>
        ) : (
          <Text style={styles.small}>{dateRange(semester)}</Text>
        )}
      </Pressable>

      {open && !summary ? (
        <View style={styles.action}>
          <Button kind="soft" small icon={CalendarClock} label="Add preferred times" onPress={onTimes} />
        </View>
      ) : summary ? (
        <Pressable
          onPress={open ? onTimes : onPress}
          accessibilityRole="button"
          accessibilityLabel={`${open ? "Edit" : "View"} preferred times: ${summary}`}
          style={({ pressed }) => [styles.times, pressed && { backgroundColor: c.pressed }]}
        >
          <CalendarClock size={20} color={c.accentIcon} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.timesLabel}>Preferred times</Text>
            <Text style={styles.timesValue}>{summary}</Text>
          </View>
          <Text style={styles.edit}>{open ? "Edit" : "View"}</Text>
          <Forward width={14} height={14} color={c.primaryText} />
        </Pressable>
      ) : null}
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    card: { borderRadius: 20, borderWidth: 1, borderColor: c.border, backgroundColor: c.card, overflow: "hidden" },
    top: { padding: 16, gap: 4 },
    titleRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 10 },
    title: { flex: 1, fontFamily: "Poppins_600SemiBold", fontSize: 16, lineHeight: 24, color: c.textPrimary },
    meta: { fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 19, color: c.textSecondary },
    small: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: c.textSecondary },
    progress: { gap: 6, marginTop: 8 },
    track: { height: 6, borderRadius: 999, backgroundColor: c.chip, overflow: "hidden" },
    fill: { height: "100%", borderRadius: 999, backgroundColor: c.success },
    action: { paddingHorizontal: 16, paddingBottom: 16 },
    times: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      minHeight: 60,
      paddingVertical: 10,
      paddingHorizontal: 16,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: c.border,
    },
    timesLabel: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 17, color: c.textSecondary },
    timesValue: { fontFamily: "Poppins_600SemiBold", fontSize: 13, lineHeight: 19, color: c.textPrimary },
    edit: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.primaryText },
  });
