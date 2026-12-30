import { memo } from "react";
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { evaluate, markText } from "../../utils/examMarks";

/**
 * One student: their mark goes in the box on the right, and what it is worth
 * shows below their name as it is typed. `register(id, input)` lets the page
 * move to the next box.
 */
function MarkRow({ sheet, candidate, typed, refused, locked, register, onType, onFocus, onLeave, onNext }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const id = candidate.candidate_id;
  const row = evaluate(sheet, candidate, typed);
  const isExam = sheet.ca_max !== null;
  const error = row.error ?? refused;
  const max = markText(sheet.max_mark);

  const result = row.grade ? (
    <View
      style={styles.result}
      accessible
      accessibilityLabel={`${isExam ? `Total ${row.total} out of ${sheet.total_max}, ` : ""}grade ${row.letter}, ${row.points} points, ${row.passed ? "passed" : "failed"}`}
    >
      <View style={[styles.letter, { backgroundColor: row.passed ? c.successSoft : c.dangerSoft }]}>
        <Text style={[styles.letterText, { color: row.passed ? c.successText : c.dangerStrong }]}>{row.letter}</Text>
      </View>
      <Text style={styles.resultText}>
        <Text style={{ fontFamily: "Poppins_600SemiBold", color: row.passed ? c.successText : c.dangerStrong }}>
          {row.passed ? "Passed" : "Failed"}
        </Text>
        {isExam ? ` · ${row.total}/${markText(sheet.total_max)}` : ""}
        {` · ${row.points} ${row.points === 1 ? "pt" : "pts"}`}
      </Text>
    </View>
  ) : null;

  return (
    <View style={styles.row}>
      <Pressable
        style={styles.copy}
        onPress={() => onNext(id, true)}
        disabled={locked || row.blocked}
        accessible={false}
      >
        <Text style={styles.name} numberOfLines={2}>
          {candidate.name}
        </Text>
        {error ? (
          <Text style={styles.error} accessibilityRole="alert">
            {error}
          </Text>
        ) : row.blocked ? (
          <Text style={styles.meta}>No CA mark yet. Enter it in the CA first.</Text>
        ) : (
          result ?? (
            <Text style={styles.meta}>
              {[candidate.matricule, isExam ? `CA ${markText(candidate.ca_mark)}/${markText(sheet.ca_max)}` : null].filter(Boolean).join(" · ") || "Not marked"}
            </Text>
          )
        )}
      </Pressable>
      {locked ? (
        <Text style={styles.locked}>{row.text ? `${row.text}/${max}` : "–"}</Text>
      ) : (
        <View style={[styles.box, row.blocked && { opacity: 0.45 }, error && { borderColor: c.danger }]}>
          <TextInput
            ref={(input) => register(id, input)}
            value={row.text}
            onChangeText={(value) => onType(id, value)}
            onFocus={() => onFocus(id)}
            onBlur={() => onLeave(id)}
            onSubmitEditing={() => onNext(id)}
            submitBehavior="submit"
            returnKeyType="next"
            keyboardType="decimal-pad"
            inputMode="decimal"
            maxLength={6}
            selectTextOnFocus
            editable={!row.blocked}
            placeholder="–"
            placeholderTextColor={c.placeholder}
            keyboardAppearance={c.scheme}
            selectionColor={c.primary}
            cursorColor={c.primary}
            accessibilityLabel={`Mark for ${candidate.name}, out of ${max}`}
            maxFontSizeMultiplier={1.3}
            style={styles.input}
          />
          <Text style={styles.max} maxFontSizeMultiplier={1.3}>{`/${max}`}</Text>
        </View>
      )}
    </View>
  );
}
export default memo(MarkRow);

const makeStyles = (c) =>
  StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      minHeight: 76,
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
    },
    copy: { flex: 1, minWidth: 0, gap: 4 },
    name: { fontFamily: "Poppins_600SemiBold", fontSize: 15, lineHeight: 22, color: c.textPrimary },
    meta: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 19, color: c.textSecondary },
    error: { fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 19, color: c.dangerStrong },
    result: { flexDirection: "row", alignItems: "center", gap: 8 },
    letter: { minWidth: 26, height: 22, paddingHorizontal: 6, borderRadius: 7, alignItems: "center", justifyContent: "center" },
    letterText: { fontFamily: "Poppins_700Bold", fontSize: 12, lineHeight: 17 },
    resultText: { flexShrink: 1, fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 19, color: c.textSecondary },
    box: {
      flexDirection: "row",
      alignItems: "center",
      flexShrink: 0,
      height: 48,
      paddingRight: 12,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.page,
    },
    input: {
      width: 58,
      height: "100%",
      paddingVertical: 0,
      paddingLeft: 8,
      paddingRight: 4,
      textAlign: "right",
      fontFamily: "Poppins_700Bold",
      fontSize: 17,
      color: c.textPrimary,
      ...(Platform.OS === "web" ? { outlineStyle: "none" } : null),
    },
    max: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.textSecondary },
    locked: { flexShrink: 0, fontFamily: "Poppins_700Bold", fontSize: 16, color: c.textPrimary },
  });
