import { Pressable, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import Sheet from "../../components/ui/Sheet";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { semesterCount } from "../../utils/semesterData";
import { branchLabel } from "../../utils/teaching";

/**
 * Which school's semesters to show: one, or all of them. It only filters the
 * page; the school the app works in is chosen in Settings.
 * Payload: { schools, value, onChange(id) }, null being all schools.
 */
export default function SchoolScopeSheet({ sheetId, payload }) {
  const { schools = [], value = null, onChange } = payload ?? {};
  const pick = (id) => {
    onChange?.(id);
    SheetManager.hide(sheetId);
  };
  const options = [
    { id: null, name: "All schools", hint: semesterCount(schools) },
    ...schools.map((s) => ({ id: s.id, name: branchLabel(s.branch) || "Your school", hint: semesterCount([s]) })),
  ];
  return (
    <Sheet id={sheetId} title="Choose a school" subtitle="Show the semesters of one school, or of all.">
      <Options options={options} value={value} onPick={pick} />
    </Sheet>
  );
}

function Options({ options, value, onPick }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.options} accessibilityRole="radiogroup">
      {options.map((option, i) => {
        const chosen = option.id === value;
        return (
          <Pressable
            key={option.id ?? "all"}
            onPress={() => onPick(option.id)}
            accessibilityRole="radio"
            accessibilityState={{ checked: chosen }}
            aria-checked={chosen}
            accessibilityLabel={`${option.name}, ${option.hint}`}
            style={({ pressed }) => [styles.option, i > 0 && styles.divider, pressed && { backgroundColor: c.pressed }]}
          >
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <Text style={styles.name}>{option.name}</Text>
              <Text style={styles.hint}>{option.hint}</Text>
            </View>
            <View style={[styles.radio, chosen && { borderColor: c.primary }]}>{chosen ? <View style={styles.dot} /> : null}</View>
          </Pressable>
        );
      })}
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    options: { borderRadius: 16, borderWidth: 1, borderColor: c.border, overflow: "hidden" },
    option: { flexDirection: "row", alignItems: "center", gap: 16, minHeight: 72, paddingVertical: 14, paddingHorizontal: 16 },
    divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
    name: { fontFamily: "Poppins_600SemiBold", fontSize: 15, lineHeight: 22, color: c.textPrimary },
    hint: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 19, color: c.textSecondary },
    radio: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 2,
      borderColor: c.border,
      alignItems: "center",
      justifyContent: "center",
    },
    dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: c.primary },
  });
