import { Pressable, StyleSheet, Text, View } from "react-native";
import { FilterLine } from "../../assets/icons/FilterLine";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";

/** Opens a page's filters. Filled in, with how many, while some are on. */
export default function FilterButton({ count = 0, onPress }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={count ? `Filter, ${count} on` : "Filter"}
      style={({ pressed }) => [styles.button, count > 0 && styles.on, pressed && { opacity: 0.7 }]}
    >
      <FilterLine width={22} height={22} color={count ? c.onPrimary : c.accentIcon} />
      {count ? (
        <View style={styles.badge}>
          <Text style={styles.count} maxFontSizeMultiplier={1.2}>
            {count}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    button: {
      width: 48,
      height: 48,
      borderRadius: 24,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
    },
    on: { backgroundColor: c.primary, borderColor: c.primary },
    badge: {
      position: "absolute",
      top: -4,
      right: -4,
      minWidth: 22,
      height: 22,
      paddingHorizontal: 5,
      borderRadius: 11,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 2,
      borderColor: c.background,
      backgroundColor: c.textPrimary,
    },
    count: { fontFamily: "Poppins_600SemiBold", fontSize: 11, lineHeight: 16, color: c.background },
  });
