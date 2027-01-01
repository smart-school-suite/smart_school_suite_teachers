import { StyleSheet, Text, View } from "react-native";
import { EmailFilled } from "../../assets/icons/EmailFilled";
import { Location } from "../../assets/icons/Location";
import { PhoneFilled } from "../../assets/icons/PhoneFilled";
import { UserDetailFilled } from "../../assets/icons/UserDetailFilled";
import { UserFilled } from "../../assets/icons/UserFilled";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";

const ICONS = { username: UserFilled, email: EmailFilled, phone: PhoneFilled, address: Location };

/** A titled card of the teacher's details, one icon row each: rows from toPersonalSections(). */
export default function InfoSection({ title, rows }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={{ gap: 8 }}>
      <ProfileSectionTitle>{title}</ProfileSectionTitle>
      <View style={styles.card}>
        {rows.map((row, i) => (
          <InfoRow key={row.key} row={row} last={i === rows.length - 1} />
        ))}
      </View>
    </View>
  );
}

export function ProfileSectionTitle({ children }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Text style={styles.title} accessibilityRole="header">
      {children}
    </Text>
  );
}

function InfoRow({ row, last }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const Icon = ICONS[row.key] ?? UserDetailFilled;
  return (
    <View style={styles.row} accessible accessibilityLabel={`${row.label}: ${row.value ?? "not provided"}`}>
      <View style={styles.iconTile}>
        <Icon width={18} height={18} color={c.accentIcon} />
      </View>
      <View style={[styles.rowBody, !last && styles.divider]}>
        <Text style={styles.label}>{row.label}</Text>
        <Text style={[styles.value, !row.value && styles.missing]}>{row.value ?? "Not provided"}</Text>
      </View>
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    title: {
      fontFamily: "Poppins_500Medium",
      fontSize: 12,
      letterSpacing: 0.8,
      textTransform: "uppercase",
      color: c.textSecondary,
      paddingHorizontal: 4,
    },
    card: { backgroundColor: c.card, borderRadius: 20, borderWidth: 1, borderColor: c.border, overflow: "hidden" },
    row: { flexDirection: "row", alignItems: "center", gap: 12, paddingLeft: 16 },
    iconTile: {
      width: 34,
      height: 34,
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: c.primarySoft,
    },
    rowBody: { flex: 1, justifyContent: "center", minHeight: 60, paddingVertical: 10, paddingRight: 16 },
    divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
    label: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: c.textSecondary },
    value: { fontFamily: "Poppins_500Medium", fontSize: 14, lineHeight: 20, color: c.textPrimary },
    missing: { fontFamily: "Poppins_400Regular", fontStyle: "italic", color: c.textSecondary },
  });
