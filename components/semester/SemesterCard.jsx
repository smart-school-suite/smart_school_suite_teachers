import { Pressable, StyleSheet, Text, View } from "react-native";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { timesSummary } from "../../utils/preferredTimes";
import { dateRange, formatDay, semesterProgressLine, semesterStatusLabel } from "../../utils/semesterData";
import Pill from "../home/Pill";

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

/** A dot and a word: the status, without competing with the specialty. */
function Status({ semester }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const color = { ongoing: c.successText, upcoming: c.primaryText }[semester.status] ?? c.textSecondary;
  return (
    <View style={styles.status}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.statusText, { color }]}>{semesterStatusLabel(semester)}</Text>
    </View>
  );
}

/** Start on the left, end on the right, and how far it is between them. */
function Dates({ semester }) {
  const styles = useThemedStyles(makeStyles);
  const progress = semesterProgressLine(semester);
  const percent = Math.round(semester.progress * 100);
  const day = (date) => (date ? formatDay(date, true) : "Not set yet");
  return (
    <View style={{ gap: 12 }}>
      <View style={styles.dates}>
        <View>
          <Text style={styles.label}>Starts</Text>
          <Text style={styles.value}>{day(semester.start)}</Text>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Text style={styles.label}>Ends</Text>
          <Text style={styles.value}>{day(semester.end)}</Text>
        </View>
      </View>
      {progress ? (
        <>
          <View style={styles.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: percent }}>
            <View style={[styles.fill, { width: `${percent}%` }]} />
          </View>
          <Text style={styles.label}>{progress}</Text>
        </>
      ) : null}
    </View>
  );
}

/** The one action of the card. Only times still to be added get a filled button. */
function PreferredTimes({ summary, open, onPress }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const verb = !open ? "View" : summary ? "Edit" : "Add";
  const add = verb === "Add";
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={add ? "Add preferred times" : `${verb} preferred times: ${summary}`}
      style={({ pressed }) => [styles.footer, pressed && { backgroundColor: c.pressed }]}
    >
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.label}>Preferred times</Text>
        <Text style={summary ? styles.value : styles.empty}>{summary || "None added yet"}</Text>
      </View>
      <View style={[styles.verb, add && styles.verbAdd]}>
        <Text style={[styles.verbText, add && { color: c.onPrimary }]}>{verb}</Text>
      </View>
    </Pressable>
  );
}

/**
 * One class's semester. Read in this order: the specialty, which semester it
 * is, when it runs, then its preferred times when they matter.
 */
export default function SemesterCard({ semester, onPress, onTimes }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const summary = timesSummary(semester.preferred.times);
  const open = semester.preferred.status === "open";
  return (
    <View style={styles.card}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${semester.title}, ${semester.name}, ${semesterStatusLabel(semester)}, ${dateRange(semester)}`}
        style={({ pressed }) => [styles.body, pressed && { backgroundColor: c.pressed }]}
      >
        <View style={{ gap: 8 }}>
          <View style={styles.eyebrow}>
            <Status semester={semester} />
            {semester.schoolYear ? <Text style={styles.label}>{semester.schoolYear}</Text> : null}
          </View>
          <View style={{ gap: 2 }}>
            <Text style={styles.title}>{semester.specialty}</Text>
            <Text style={styles.meta}>{[semester.level, semester.name].filter(Boolean).join(" · ")}</Text>
          </View>
        </View>
        <Dates semester={semester} />
      </Pressable>
      {open || summary ? <PreferredTimes summary={summary} open={open} onPress={open ? onTimes : onPress} /> : null}
    </View>
  );
}

// Three text levels only: the title, values, and quiet labels.
const makeStyles = (c) =>
  StyleSheet.create({
    card: { borderRadius: 24, borderWidth: 1, borderColor: c.border, backgroundColor: c.card, overflow: "hidden" },
    body: { padding: INSET, gap: 24 },
    eyebrow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
    status: { flexDirection: "row", alignItems: "center", gap: 8 },
    dot: { width: 8, height: 8, borderRadius: 4 },
    statusText: { fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 20 },
    title: { fontFamily: "Poppins_700Bold", fontSize: 22, lineHeight: 30, color: c.textPrimary },
    meta: { fontFamily: "Poppins_400Regular", fontSize: 14, lineHeight: 21, color: c.textSecondary },
    label: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 20, color: c.textSecondary },
    value: { fontFamily: "Poppins_500Medium", fontSize: 15, lineHeight: 22, color: c.textPrimary },
    empty: { fontFamily: "Poppins_400Regular", fontSize: 15, lineHeight: 22, color: c.textSecondary },
    dates: { flexDirection: "row", justifyContent: "space-between", gap: 16 },
    track: { height: 4, borderRadius: 999, backgroundColor: c.chip, overflow: "hidden" },
    fill: { height: "100%", borderRadius: 999, backgroundColor: c.success },
    footer: {
      flexDirection: "row",
      alignItems: "center",
      gap: 16,
      paddingVertical: 16,
      paddingHorizontal: INSET,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: c.border,
    },
    verb: {
      minWidth: 72,
      height: 40,
      paddingHorizontal: 16,
      borderRadius: 999,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: c.primarySoft,
    },
    verbAdd: { backgroundColor: c.primary },
    verbText: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.primaryText },
  });
