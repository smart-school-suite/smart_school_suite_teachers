import { StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import DayTimes from "../../components/semester/DayTimes";
import { StatusPill } from "../../components/semester/SemesterCard";
import Button from "../../components/ui/Button";
import Sheet from "../../components/ui/Sheet";
import { useThemedStyles } from "../../theme/ThemeScope";
import { hoursLabel, minutesOf } from "../../utils/preferredTimes";
import { closedReason, dateRange } from "../../utils/semesterData";
import { branchLabel } from "../../utils/teaching";

/**
 * One class's semester: where and when it is, what the teacher gives in it and
 * the times they prefer. Payload: { semester, onTimes } (opens the times page).
 */
export default function SemesterSheet({ sheetId, payload }) {
  const { semester, onTimes } = payload ?? {};
  if (!semester) return null;
  const open = semester.preferred.status === "open";
  const hasTimes = semester.preferred.times.length > 0;
  const close = () => SheetManager.hide(sheetId);
  const chooseTimes = async () => {
    await close();
    onTimes?.();
  };
  return (
    <Sheet
      id={sheetId}
      title={semester.specialty}
      subtitle={[semester.level, semester.name, semester.schoolYear].filter(Boolean).join(" · ")}
      footer={
        open ? (
          <Button label={hasTimes ? "Edit preferred times" : "Add preferred times"} onPress={chooseTimes} />
        ) : (
          <Button label="Done" onPress={close} />
        )
      }
    >
      <Details semester={semester} />
    </Sheet>
  );
}

function Row({ label, value }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.row} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

function Details({ semester }) {
  const styles = useThemedStyles(makeStyles);
  const { times } = semester.preferred;
  const reason = closedReason(semester);
  return (
    <>
      <StatusPill semester={semester} />
      <View style={styles.rows}>
        <Row label="School" value={branchLabel(semester.branch) || "Your school"} />
        <Row label="Dates" value={dateRange(semester)} />
        <Row label="Timetable" value={semester.timetablePublished ? "Published" : "Not published yet"} />
        <Row
          label="You teach"
          value={semester.courses.map((c) => [c.code, c.title].filter(Boolean).join(" ")).join("\n") || "No course given to you yet"}
        />
      </View>
      <View style={{ gap: 8 }}>
        <Text style={styles.heading} accessibilityRole="header">
          {`Preferred times${times.length ? ` · ${hoursLabel(minutesOf(times))} a week` : ""}`}
        </Text>
        {times.length ? <DayTimes times={times} /> : null}
        {reason || !times.length ? (
          <Text style={styles.note}>{reason ?? "None yet. Your school can place your lessons at any time."}</Text>
        ) : null}
      </View>
    </>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    rows: { gap: 10 },
    row: { flexDirection: "row", gap: 12 },
    label: { width: 92, fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 20, color: c.textSecondary },
    value: { flex: 1, fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 20, color: c.textPrimary },
    heading: { fontFamily: "Poppins_600SemiBold", fontSize: 15, lineHeight: 22, color: c.textPrimary },
    note: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 20, color: c.textSecondary },
  });
