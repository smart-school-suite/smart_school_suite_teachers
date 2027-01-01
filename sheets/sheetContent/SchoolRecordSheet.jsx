import { StyleSheet, Text, View } from "react-native";
import { useSelector } from "react-redux";
import StandingPill from "../../components/profile/StandingPill";
import Sheet from "../../components/ui/Sheet";
import { useThemedStyles } from "../../theme/ThemeScope";
import { joinedOn, qualificationRow, standing } from "../../utils/schoolRecords";
import { getDisplayName } from "../../utils/teacher";
import { branchLabel } from "../../utils/teaching";

/** What one school's administration has on record about the teacher. Payload: { record }. */
export default function SchoolRecordSheet({ sheetId, payload }) {
  const record = payload?.record;
  return (
    <Sheet id={sheetId} title="How this school sees you" subtitle={branchLabel(record?.school_branch)}>
      {record ? <Record record={record} /> : null}
    </Sheet>
  );
}

function Record({ record }) {
  const styles = useThemedStyles(makeStyles);
  const user = useSelector((state) => state.auth.user);
  const { note } = standing(record);
  const qualifications = record.qualifications.map((q) => ({ id: q.id, ...qualificationRow(q) })).filter((q) => q.title);
  const rows = [
    ["Name", getDisplayName(user)],
    ["Role", "Instructor"],
    ["Since", joinedOn(record.joined_at)],
    ["Email", user?.email],
    ["Phone", user?.phone],
    ["Courses", String(record.courses_count)],
    ["Levels", record.levels.map((level) => level.name).join(", ") || "None set"],
  ].filter(([, value]) => value);

  return (
    <>
      <View style={{ gap: 8, alignItems: "flex-start" }}>
        <StandingPill record={record} />
        {note ? <Text style={styles.note}>{note}</Text> : null}
      </View>
      <View style={{ gap: 12 }}>
        {rows.map(([label, value]) => (
          <View key={label} style={styles.row} accessible accessibilityLabel={`${label}: ${value}`}>
            <Text style={styles.label}>{label}</Text>
            <Text style={styles.value}>{value}</Text>
          </View>
        ))}
      </View>
      <View style={{ gap: 10, paddingTop: 8 }}>
        <Text style={styles.heading} accessibilityRole="header">
          Qualifications
        </Text>
        {qualifications.map((q) => (
          <View key={q.id} accessible>
            <Text style={styles.value}>{q.title}</Text>
            {q.detail ? <Text style={styles.note}>{q.detail}</Text> : null}
          </View>
        ))}
        {qualifications.length ? null : <Text style={styles.note}>None on record at this school.</Text>}
      </View>
      <Text style={styles.note}>Something wrong? Ask this school&apos;s administration to correct it.</Text>
    </>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    row: { flexDirection: "row", gap: 16 },
    label: { width: 80, fontFamily: "Poppins_400Regular", fontSize: 14, lineHeight: 21, color: c.textSecondary },
    value: { flexShrink: 1, flexGrow: 1, flexBasis: 0, fontFamily: "Poppins_600SemiBold", fontSize: 14, lineHeight: 21, color: c.textPrimary },
    heading: { fontFamily: "Poppins_600SemiBold", fontSize: 15, lineHeight: 22, color: c.textPrimary },
    note: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 20, color: c.textSecondary },
  });
