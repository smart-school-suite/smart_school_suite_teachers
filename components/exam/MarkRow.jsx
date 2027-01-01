import { memo } from "react";
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { evaluate, markText } from "../../utils/examMarks";

/**
 * One student. Read in this order: their name, the mark in the box beside it,
 * then what it is worth, graded as it is typed. The result keeps its place
 * while it is empty, so cards don't move under the teacher's finger.
 * `register(id, input)` lets the page move to the next box.
 */
function MarkRow({ sheet, candidate, typed, refused, locked, register, onType, onFocus, onLeave, onNext, focused }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const id = candidate.candidate_id;
  const row = evaluate(sheet, candidate, typed);
  const isExam = sheet.ca_max !== null;
  const error = row.error ?? refused;
  const max = markText(sheet.max_mark);

  return (
    <View style={[styles.card, focused && { borderColor: c.primary }]}>
      <View style={styles.top}>
        <Pressable style={styles.copy} onPress={() => onNext(id, true)} disabled={locked || row.blocked} accessible={false}>
          <Text style={styles.name} numberOfLines={2}>
            {candidate.name}
          </Text>
          {candidate.matricule ? <Text style={styles.meta}>{candidate.matricule}</Text> : null}
          {isExam && candidate.ca_mark !== null ? (
            <Text style={styles.meta}>
              {"CA mark "}
              <Text style={styles.strong}>{markText(candidate.ca_mark)}</Text>
              {`/${markText(sheet.ca_max)}`}
            </Text>
          ) : null}
        </Pressable>
        {locked ? (
          <Text style={styles.locked}>
            {row.text || "–"}
            <Text style={styles.max}>{` /${max}`}</Text>
          </Text>
        ) : (
          <View style={[styles.box, focused && { borderColor: c.primary }, row.blocked && { opacity: 0.45 }, error && { borderColor: c.danger }]}>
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
              maxFontSizeMultiplier={1.2}
              style={styles.input}
            />
            <Text style={styles.max} maxFontSizeMultiplier={1.2}>{`/${max}`}</Text>
          </View>
        )}
      </View>

      <Result sheet={sheet} row={row} error={error} isExam={isExam} />
    </View>
  );
}
export default memo(MarkRow);

/** What the mark is worth: the grade, passed or failed, and the total. Or what is wrong with it. */
function Result({ sheet, row, error, isExam }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  if (error) {
    return (
      <View style={[styles.result, { backgroundColor: c.dangerSoft }]}>
        <Text style={[styles.message, { color: c.dangerStrong }]} accessibilityRole="alert">
          {error}
        </Text>
      </View>
    );
  }
  if (!row.grade) {
    return (
      <View style={[styles.result, { backgroundColor: c.chip }]}>
        <Text style={styles.message}>{row.blocked ? "No CA mark yet. Enter it in the CA first." : "Not marked yet"}</Text>
      </View>
    );
  }
  const color = row.passed ? c.successText : c.dangerStrong;
  const points = `${row.points} ${row.points === 1 ? "point" : "points"}`;
  const total = `${row.total}/${markText(sheet.total_max)}`;
  return (
    <View
      style={[styles.result, { backgroundColor: row.passed ? c.successSoft : c.dangerSoft }]}
      accessible
      accessibilityLabel={`Grade ${row.letter}, ${row.passed ? "passed" : "failed"}, ${isExam ? `total ${total}, ` : ""}${points}`}
    >
      <Text style={[styles.letter, { color }]} maxFontSizeMultiplier={1.3}>
        {row.letter}
      </Text>
      <Text style={[styles.verdict, { color }]}>{row.passed ? "Passed" : "Failed"}</Text>
      <View style={{ alignItems: "flex-end" }}>
        {isExam ? <Text style={styles.total}>{total}</Text> : null}
        <Text style={isExam ? styles.points : styles.total}>{points}</Text>
      </View>
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    card: { gap: 16, padding: 18, borderRadius: 24, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
    top: { flexDirection: "row", alignItems: "center", gap: 16 },
    copy: { flex: 1, minWidth: 0, gap: 2 },
    name: { fontFamily: "Poppins_700Bold", fontSize: 17, lineHeight: 25, color: c.textPrimary },
    meta: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 20, color: c.textSecondary },
    strong: { fontFamily: "Poppins_600SemiBold", color: c.textPrimary },
    box: {
      flexDirection: "row",
      alignItems: "center",
      flexShrink: 0,
      height: 64,
      paddingRight: 14,
      borderRadius: 18,
      borderWidth: 1.5,
      borderColor: c.border,
      backgroundColor: c.page,
    },
    input: {
      width: 76,
      height: "100%",
      paddingVertical: 0,
      paddingLeft: 8,
      paddingRight: 4,
      textAlign: "right",
      fontFamily: "Poppins_700Bold",
      fontSize: 24,
      color: c.textPrimary,
      ...(Platform.OS === "web" ? { outlineStyle: "none" } : null),
    },
    max: { fontFamily: "Poppins_500Medium", fontSize: 14, color: c.textSecondary },
    locked: { flexShrink: 0, fontFamily: "Poppins_700Bold", fontSize: 24, lineHeight: 34, color: c.textPrimary },
    result: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 60, paddingVertical: 8, paddingHorizontal: 16, borderRadius: 16 },
    letter: { minWidth: 24, fontFamily: "Poppins_700Bold", fontSize: 24, lineHeight: 34 },
    verdict: { flex: 1, minWidth: 0, fontFamily: "Poppins_600SemiBold", fontSize: 15, lineHeight: 22 },
    total: { fontFamily: "Poppins_700Bold", fontSize: 16, lineHeight: 24, color: c.textPrimary },
    points: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 19, color: c.textSecondary },
    message: { flex: 1, fontFamily: "Poppins_500Medium", fontSize: 14, lineHeight: 21, color: c.textSecondary },
  });
