import { Pressable, StyleSheet, Text, View } from "react-native";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { materialLine } from "../../utils/materials";
import FileTile from "./FileTile";

/** One material: its title, then what file it is, and who can't see it yet or who shared it. */
export default function MaterialCard({ material, onPress }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const line = materialLine(material);
  const draft = material.status === "draft";
  const from = !material.can_manage && material.uploaded_by?.name ? `Shared by ${material.uploaded_by.name}` : null;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[material.title, line, draft && "Hidden from students", from].filter(Boolean).join(", ")}
      style={({ pressed }) => [styles.card, pressed && { backgroundColor: c.pressed }]}
    >
      <FileTile extension={material.extension} />
      <View style={styles.copy}>
        <Text style={styles.title} numberOfLines={2}>
          {material.title}
        </Text>
        <Text style={styles.line} numberOfLines={1}>
          {line}
        </Text>
        {draft ? <Text style={[styles.line, { color: c.warnText }]}>Hidden from students</Text> : null}
        {from ? (
          <Text style={styles.line} numberOfLines={1}>
            {from}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    card: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
      padding: 16,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
    },
    copy: { flex: 1, minWidth: 0, gap: 2 },
    title: { fontFamily: "Poppins_600SemiBold", fontSize: 16, lineHeight: 23, color: c.textPrimary },
    line: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 19, color: c.textSecondary },
  });
