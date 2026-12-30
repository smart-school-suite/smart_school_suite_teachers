import { Pressable, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import Sheet from "../../components/ui/Sheet";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";

/**
 * Choose one of a list, such as the school or class to show.
 * Payload: { title, subtitle, groups: [{ title, options: [{ id, name, hint }] }],
 * value, onChange(id) }. A group's title is optional.
 */
export default function ChoiceSheet({ sheetId, payload }) {
  const { title, subtitle, groups = [], value = null, onChange } = payload ?? {};
  const pick = (id) => {
    onChange?.(id);
    SheetManager.hide(sheetId);
  };
  return (
    <Sheet id={sheetId} title={title} subtitle={subtitle}>
      {groups.map((group, i) => (
        <Group key={group.title ?? i} group={group} value={value} onPick={pick} />
      ))}
    </Sheet>
  );
}

function Group({ group, value, onPick }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={{ gap: 8 }}>
      {group.title ? (
        <Text style={styles.group} accessibilityRole="header">
          {group.title}
        </Text>
      ) : null}
      <Options options={group.options} value={value} onPick={onPick} />
    </View>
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
            accessibilityLabel={[option.name, option.hint].filter(Boolean).join(", ")}
            style={({ pressed }) => [styles.option, i > 0 && styles.divider, pressed && { backgroundColor: c.pressed }]}
          >
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <Text style={styles.name}>{option.name}</Text>
              {option.hint ? <Text style={styles.hint}>{option.hint}</Text> : null}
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
    group: { fontFamily: "Poppins_600SemiBold", fontSize: 14, lineHeight: 20, color: c.textPrimary },
    options: { borderRadius: 16, borderWidth: 1, borderColor: c.border, overflow: "hidden" },
    option: { flexDirection: "row", alignItems: "center", gap: 16, minHeight: 64, paddingVertical: 12, paddingHorizontal: 16 },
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
