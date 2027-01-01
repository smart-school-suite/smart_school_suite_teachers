import { Pressable, StyleSheet, Text, View } from "react-native";
import { EmailFilled } from "../../assets/icons/EmailFilled";
import { Forward } from "../../assets/icons/Forward";
import { Location } from "../../assets/icons/Location";
import { PhoneFilled } from "../../assets/icons/PhoneFilled";
import { UserDetailFilled } from "../../assets/icons/UserDetailFilled";
import { UserFilled } from "../../assets/icons/UserFilled";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { EDITABLE_FIELDS } from "../../utils/profileEdit";

const ICONS = { username: UserFilled, email: EmailFilled, phone: PhoneFilled, address: Location };

/** The rows a teacher can change themselves: they open Edit profile at that field. */
const EDITABLE = new Set(EDITABLE_FIELDS.map((f) => f.key));

/** A titled card of the teacher's details, one icon row each: rows from toPersonalSections(). */
export default function InfoSection({ title, rows, onEdit }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={{ gap: 8 }}>
      <ProfileSectionTitle>{title}</ProfileSectionTitle>
      <View style={styles.card}>
        {rows.map((row, i) => (
          <InfoRow key={row.key} row={row} last={i === rows.length - 1} onEdit={EDITABLE.has(row.key) ? () => onEdit(row.key) : null} />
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

function InfoRow({ row, last, onEdit }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const Icon = ICONS[row.key] ?? UserDetailFilled;
  const label = `${row.label}: ${row.value ?? "not provided"}`;
  const content = (pressed) => (
    <View style={[styles.row, pressed && { backgroundColor: c.pressed }]}>
      <View style={styles.iconTile}>
        <Icon width={18} height={18} color={c.accentIcon} />
      </View>
      <View style={[styles.rowBody, !last && styles.divider]}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.label}>{row.label}</Text>
          <Text style={[styles.value, !row.value && styles.missing]}>{row.value ?? (onEdit ? "Add yours" : "Not provided")}</Text>
        </View>
        {onEdit ? <Text style={styles.edit}>Edit</Text> : null}
        {onEdit ? <Forward width={16} height={16} color={c.textSecondary} /> : null}
      </View>
    </View>
  );
  if (!onEdit) {
    return (
      <View accessible accessibilityLabel={label}>
        {content(false)}
      </View>
    );
  }
  return (
    <Pressable onPress={onEdit} accessibilityRole="button" accessibilityLabel={label} accessibilityHint={`Change your ${row.label.toLowerCase()}`}>
      {({ pressed }) => content(pressed)}
    </Pressable>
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
    rowBody: { flex: 1, flexDirection: "row", alignItems: "center", gap: 6, minHeight: 60, paddingVertical: 10, paddingRight: 16 },
    divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
    label: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: c.textSecondary },
    value: { fontFamily: "Poppins_500Medium", fontSize: 14, lineHeight: 20, color: c.textPrimary },
    edit: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.scheme === "dark" ? c.primaryText : c.primary },
    missing: { fontFamily: "Poppins_400Regular", fontStyle: "italic", color: c.textSecondary },
  });
