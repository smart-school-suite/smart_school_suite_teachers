import { StyleSheet, Text, TextInput, View } from "react-native";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";

/** A labelled text box for forms in sheets. `lines` above 1 makes it grow. */
export default function TextField({ label, value, onChangeText, placeholder, maxLength, lines = 1 }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={c.placeholder}
        accessibilityLabel={label}
        maxLength={maxLength}
        multiline={lines > 1}
        numberOfLines={lines}
        keyboardAppearance={c.scheme}
        selectionColor={c.primary}
        cursorColor={c.primary}
        style={[styles.input, lines > 1 && styles.tall]}
      />
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    label: { fontFamily: "Poppins_600SemiBold", fontSize: 14, lineHeight: 20, color: c.textPrimary },
    input: {
      minHeight: 52,
      paddingHorizontal: 16,
      paddingVertical: 14,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      fontFamily: "Poppins_400Regular",
      fontSize: 15,
      color: c.textPrimary,
    },
    tall: { minHeight: 96, maxHeight: 160, textAlignVertical: "top" },
  });
