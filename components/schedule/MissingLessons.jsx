import { Pressable, StyleSheet, Text } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import { Forward } from "../../assets/icons/Forward";
import { InfoLine } from "../../assets/icons/InfoLine";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";

/** One line saying lessons are missing, opening why. Nothing while none are. `items`: see missingIn. */
export default function MissingLessons({ items, style }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  if (!items?.length) return null;
  return (
    <Pressable
      onPress={() => SheetManager.show("missing-lessons-sheet", { payload: { items } })}
      accessibilityRole="button"
      accessibilityHint="Shows which schools and classes, and why"
      style={({ pressed }) => [styles.row, style, pressed && { opacity: 0.7 }]}
    >
      <InfoLine width={18} height={18} color={c.warnText} />
      <Text style={styles.text}>Some lessons can&apos;t be shown yet</Text>
      <Forward width={18} height={18} color={c.warnText} />
    </Pressable>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      minHeight: 44,
      paddingVertical: 10,
      paddingHorizontal: 14,
      borderRadius: 14,
      backgroundColor: c.warnSoft,
    },
    text: { flex: 1, fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 20, color: c.warnText },
  });
