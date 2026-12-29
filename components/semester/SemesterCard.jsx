import CalendarClock from "lucide-react-native/icons/calendar-clock";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Forward } from "../../assets/icons/Forward";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { timesSummary } from "../../utils/preferredTimes";
import { dateRange, formatDay, semesterProgressLine, semesterStatusLabel } from "../../utils/semesterData";
import Pill from "../home/Pill";
import Button from "../ui/Button";

const INSET = 20;

/** Green while running, blue before, neutral once over. */
export function StatusPill({ semester }) {
  const c = useColors();
  const tone = { ongoing: [c.successText, c.successSoft], upcoming: [c.primaryText, c.primarySoft] }[semester.status] ?? [
    c.textSecondary,
    c.chip,
  ];
  return <Pill label={semesterStatusLabel(semester)} color={tone[0]} backgroundColor={tone[1]} />;
}

function DateBlock({ label, date }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={{ flex: 1, gap: 2 }} accessible>
      <Text style={styles.small}>{label}</Text>
      <Text style={styles.date}>{date ? formatDay(date, true) : "Not set yet"}</Text>
    </View>
  );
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
        accessibilityLabel={`${semester.title}, ${semester.name}, ${semesterStatusLabel(semester)}, ${dateRange(semester)}`}
        style={({ pressed }) => [styles.top, pressed && { backgroundColor: c.pressed }]}
      >
        <StatusPill semester={semester} />
        <View style={{ gap: 4 }}>
          <Text style={styles.title}>{semester.specialty}</Text>
          <Text style={styles.meta}>{[semester.level, semester.name, semester.schoolYear].filter(Boolean).join(" · ")}</Text>
        </View>
        <View style={styles.dates}>
          <DateBlock label="Start date" date={semester.start} />
          <DateBlock label="End date" date={semester.end} />
        </View>
        {progress ? (
          <View style={{ gap: 8 }}>
            <View
              style={styles.track}
              accessibilityRole="progressbar"
              accessibilityValue={{ min: 0, max: 100, now: Math.round(semester.progress * 100) }}
            >
              <View style={[styles.fill, { width: `${Math.round(semester.progress * 100)}%` }]} />
            </View>
            <Text style={styles.small}>{progress}</Text>
          </View>
        ) : null}
      </Pressable>

      {open && !summary ? (
        <View style={styles.action}>
          <Button kind="soft" icon={CalendarClock} label="Add preferred times" onPress={onTimes} />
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
    card: { borderRadius: 24, borderWidth: 1, borderColor: c.border, backgroundColor: c.card, overflow: "hidden" },
    // One inset and one gap all through the card.
    top: { padding: INSET, gap: INSET },
    title: { fontFamily: "Poppins_700Bold", fontSize: 20, lineHeight: 28, color: c.textPrimary },
    meta: { fontFamily: "Poppins_500Medium", fontSize: 14, lineHeight: 21, color: c.textSecondary },
    small: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 19, color: c.textSecondary },
    dates: { flexDirection: "row", gap: INSET },
    date: { fontFamily: "Poppins_600SemiBold", fontSize: 15, lineHeight: 22, color: c.textPrimary },
    track: { height: 8, borderRadius: 999, backgroundColor: c.chip, overflow: "hidden" },
    fill: { height: "100%", borderRadius: 999, backgroundColor: c.success },
    action: { paddingHorizontal: INSET, paddingBottom: INSET },
    times: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: INSET,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: c.border,
    },
    timesLabel: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 19, color: c.textSecondary },
    timesValue: { fontFamily: "Poppins_600SemiBold", fontSize: 14, lineHeight: 21, color: c.textPrimary },
    edit: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.primaryText },
  });
