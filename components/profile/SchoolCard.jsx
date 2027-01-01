import { Pressable, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import { Forward } from "../../assets/icons/Forward";
import { SchoolFilled } from "../../assets/icons/SchoolFilled";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { specialtyRows } from "../../utils/schoolRecords";
import { branchLabel } from "../../utils/teaching";
import StandingPill from "./StandingPill";

/** One school: the specialties it lets the teacher teach, and a way to everything it records about them. */
export default function SchoolCard({ record }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const rows = specialtyRows(record.specialties);
  const name = branchLabel(record.school_branch) || "School";
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={styles.iconTile}>
          <SchoolFilled width={18} height={18} color={c.accentIcon} />
        </View>
        <View style={styles.heading}>
          <Text style={styles.school} accessibilityRole="header">
            {name}
          </Text>
          <StandingPill record={record} />
        </View>
      </View>

      <View style={styles.body}>
        <Text style={styles.label}>Specialties you can teach</Text>
        {rows.length ? (
          rows.map((row) => (
            <View key={row.name} accessible>
              <Text style={styles.specialty}>{row.name}</Text>
              {row.levels ? <Text style={styles.levels}>{row.levels}</Text> : null}
            </View>
          ))
        ) : (
          <Text style={styles.levels}>This school has not given you any yet.</Text>
        )}
      </View>

      <Pressable
        onPress={() => SheetManager.show("school-record-sheet", { payload: { record } })}
        accessibilityRole="button"
        accessibilityLabel={`How ${name} sees you`}
        style={({ pressed }) => [styles.more, pressed && { backgroundColor: c.pressed }]}
      >
        <Text style={styles.moreText}>How this school sees you</Text>
        <Forward width={16} height={16} color={c.textSecondary} />
      </Pressable>
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    card: { backgroundColor: c.card, borderRadius: 20, borderWidth: 1, borderColor: c.border, overflow: "hidden" },
    top: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingTop: 16, paddingHorizontal: 16 },
    iconTile: {
      width: 34,
      height: 34,
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: c.primarySoft,
    },
    heading: { flex: 1, alignItems: "flex-start", gap: 6, paddingTop: 5 },
    school: { fontFamily: "Poppins_700Bold", fontSize: 16, lineHeight: 23, color: c.textPrimary },
    // Lined up under the school's name.
    body: { paddingLeft: 62, paddingRight: 16, paddingTop: 14, paddingBottom: 16, gap: 10 },
    label: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: c.textSecondary },
    specialty: { fontFamily: "Poppins_500Medium", fontSize: 14, lineHeight: 20, color: c.textPrimary },
    levels: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: c.textSecondary },
    more: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      minHeight: 52,
      paddingHorizontal: 16,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: c.border,
    },
    moreText: { flex: 1, fontFamily: "Poppins_500Medium", fontSize: 14, lineHeight: 20, color: c.textPrimary },
  });
