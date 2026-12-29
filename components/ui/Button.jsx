import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";

/** A full-width pill button. `kind`: "primary", "soft", "plain" or "danger". */
export default function Button({ label, onPress, kind = "primary", icon: Icon, disabled = false, busy = false, small = false, style }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const color = { primary: c.onPrimary, soft: c.primaryText, plain: c.textPrimary, danger: c.dangerStrong }[kind];
  const off = disabled || busy;
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy }}
      style={({ pressed }) => [
        styles.button,
        small && styles.small,
        styles[kind],
        pressed && { opacity: 0.8 },
        disabled && !busy && { opacity: 0.45 },
        style,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={color} />
      ) : (
        <>
          {Icon ? <Icon size={18} width={18} height={18} color={color} /> : null}
          <Text style={[styles.text, { color }]} numberOfLines={1}>
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    button: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      height: 52,
      paddingHorizontal: 20,
      borderRadius: 999,
    },
    small: { height: 44 },
    primary: { backgroundColor: c.primary },
    soft: { backgroundColor: c.primarySoft },
    plain: { borderWidth: 1, borderColor: c.border },
    danger: { backgroundColor: c.dangerSoft },
    text: { fontFamily: "Poppins_600SemiBold", fontSize: 15, flexShrink: 1 },
  });
