import { StyleSheet, Text, View } from "react-native";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { markText } from "../../utils/examMarks";

/** A grade scale, highest grade first: each grade, the marks that earn it and what it means. */
export default function GradeList({ grades }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.list}>
      {grades.map((grade, i) => {
        const failed = grade.result === "failed";
        const points = Number(grade.grade_points) || 0;
        // Some schools repeat the letter here; then it says nothing new.
        const performance = grade.performance && grade.performance !== grade.letter_grade ? grade.performance : null;
        return (
          <View key={`${grade.letter_grade}-${i}`} style={[styles.row, i > 0 && styles.divider]} accessible>
            <Text style={[styles.letter, { color: failed ? c.dangerStrong : c.successText }]}>{grade.letter_grade || "–"}</Text>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.range}>{`${markText(grade.minimum_score)} – ${markText(grade.maximum_score)}`}</Text>
              {performance ? <Text style={styles.note}>{performance}</Text> : null}
            </View>
            <Text style={styles.note}>{`${failed ? "Failed" : "Passed"} · ${points} ${points === 1 ? "point" : "points"}`}</Text>
          </View>
        );
      })}
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    list: { paddingHorizontal: 16, borderRadius: 18, borderWidth: 1, borderColor: c.border },
    row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, paddingVertical: 10 },
    divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
    letter: { minWidth: 32, fontFamily: "Poppins_700Bold", fontSize: 20, lineHeight: 28 },
    range: { fontFamily: "Poppins_600SemiBold", fontSize: 15, lineHeight: 22, color: c.textPrimary },
    note: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 19, color: c.textSecondary },
  });
