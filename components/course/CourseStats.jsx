import { StyleSheet, Text, View } from "react-native";
import { useThemedStyles } from "../../theme/ThemeScope";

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

const makeStyles = (c) =>
  StyleSheet.create({
    row: { flexDirection: "row" },
    stat: { flex: 1, minWidth: 0 },
    divided: { paddingLeft: 16, borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: c.border },
    value: { fontFamily: "Poppins_600SemiBold", fontSize: 18, lineHeight: 26, color: c.textPrimary },
    unit: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 26, color: c.textSecondary },
    label: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: c.textSecondary },
  });
