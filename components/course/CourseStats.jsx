import Users from "lucide-react-native/icons/users";
import { StyleSheet, Text, View } from "react-native";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";

function Stat({ value, unit, label, divided }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={[styles.stat, divided && styles.divided]}>
      <Text style={styles.value} numberOfLines={1}>
        {value}
        {unit ? <Text style={styles.unit}>{unit}</Text> : null}
      </Text>
      <Text style={styles.label} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/** A course in numbers: its students, credits, and the teacher's lectures a week. */
export default function CourseStats({ course }) {
  const styles = useThemedStyles(makeStyles);
  const { students, credit, weeklyLessons } = course;
  return (
    <View style={styles.row}>
      {students == null ? null : <Stat value={students.toLocaleString("en-GB")} label={students === 1 ? "Student" : "Students"} />}
      <Stat value={credit} label={credit === 1 ? "Credit" : "Credits"} divided={students != null} />
      <Stat value={weeklyLessons} unit=" / week" label={weeklyLessons === 1 ? "Lecture" : "Lectures"} divided />
    </View>
  );
}

/** The same numbers on one line, for a card: "46 students · 4 credits · 5 lectures a week". */
export function CourseNumbers({ course }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const { students, credit, weeklyLessons } = course;
  const parts = [
    students == null ? null : [students, students === 1 ? "student" : "students"],
    [credit, credit === 1 ? "credit" : "credits"],
    [weeklyLessons, weeklyLessons === 1 ? "lecture a week" : "lectures a week"],
  ].filter(Boolean);
  return (
    <View style={styles.line}>
      <View style={styles.lineIcon}>
        <Users size={16} color={c.textSecondary} />
      </View>
      <Text style={styles.lineText}>
        {parts.map(([value, label], i) => (
          <Text key={label}>
            {i ? " · " : ""}
            <Text style={styles.number}>{value.toLocaleString("en-GB")}</Text>
            {/* Words stay with their number when the line wraps. */}
            {`\u00A0${label.replaceAll(" ", "\u00A0")}`}
          </Text>
        ))}
      </Text>
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    row: { flexDirection: "row" },
    stat: { flex: 1, minWidth: 0 },
    divided: { paddingLeft: 16, borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: c.border },
    value: { fontFamily: "Poppins_600SemiBold", fontSize: 18, lineHeight: 26, color: c.textPrimary },
    unit: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 26, color: c.textSecondary },
    label: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: c.textSecondary },
    line: { flexDirection: "row", gap: 6 },
    lineIcon: { height: 20, justifyContent: "center" },
    lineText: { flex: 1, minWidth: 0, fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 20, color: c.textSecondary },
    number: { fontFamily: "Poppins_600SemiBold", color: c.textPrimary },
  });
