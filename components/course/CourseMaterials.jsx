import CircleAlert from "lucide-react-native/icons/circle-alert";
import FileCheck from "lucide-react-native/icons/file-check";
import FileText from "lucide-react-native/icons/file-text";
import Plus from "lucide-react-native/icons/plus";
import Upload from "lucide-react-native/icons/upload";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useMaterialUploads } from "../../hooks/api/material/useMaterials";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { materialsSummary } from "../../utils/materials";

const ICONS = { empty: FileText, unknown: FileText, added: FileCheck, busy: Upload, failed: CircleAlert };

/**
 * The foot of a course card: whether its learning materials have been added,
 * and one button to add or manage them. Filled while there are none, as that
 * is what is left to do; quieter once there are.
 */
export default function CourseMaterials({ course, onPress }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const { status, title, hint, action } = materialsSummary(course.materials, useMaterialUploads(course.id));
  const Icon = ICONS[status];
  const tone = {
    empty: [c.textSecondary, c.chip],
    unknown: [c.textSecondary, c.chip],
    added: [c.successText, c.successSoft],
    busy: [c.primaryText, c.primarySoft],
    failed: [c.dangerStrong, c.dangerSoft],
  }[status];
  const filled = status === "empty";

  return (
    <View style={styles.row}>
      <View style={styles.state}>
        <View style={[styles.icon, { backgroundColor: tone[1] }]}>
          <Icon size={20} color={tone[0]} />
        </View>
        <View style={styles.copy} accessible accessibilityLabel={[title, hint].filter(Boolean).join(", ")}>
          <Text style={styles.title}>
            {title}
          </Text>
          {hint ? (
            <Text style={styles.hint}>
              {hint}
            </Text>
          ) : null}
        </View>
      </View>
      <Pressable
        onPress={onPress}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={`${action} learning materials for ${course.title}`}
        style={({ pressed }) => [styles.button, filled ? styles.filled : styles.soft, pressed && { opacity: 0.8 }]}
      >
        {filled ? <Plus size={18} color={c.onPrimary} /> : null}
        <Text style={[styles.buttonText, { color: filled ? c.onPrimary : c.primaryText }]} maxFontSizeMultiplier={1.3}>
          {action}
        </Text>
      </Pressable>
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    row: {
      flexDirection: "row",
      // On a small phone, or with large text, the button takes a line of its own.
      flexWrap: "wrap",
      alignItems: "center",
      gap: 12,
      paddingTop: 16,
      marginTop: 2,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: c.border,
    },
    state: { flexDirection: "row", alignItems: "center", gap: 12, flexGrow: 1000, flexShrink: 1, flexBasis: 170, minWidth: 0 },
    icon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", flexShrink: 0 },
    copy: { flex: 1, minWidth: 0 },
    title: { fontFamily: "Poppins_600SemiBold", fontSize: 14, lineHeight: 21, color: c.textPrimary },
    hint: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: c.textSecondary },
    button: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 4,
      minHeight: 44,
      flexGrow: 1,
      paddingHorizontal: 18,
      borderRadius: 22,
      flexShrink: 0,
    },
    filled: { backgroundColor: c.primary },
    soft: { backgroundColor: c.primarySoft },
    buttonText: { fontFamily: "Poppins_600SemiBold", fontSize: 14 },
  });
