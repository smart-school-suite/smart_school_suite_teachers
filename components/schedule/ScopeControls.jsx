import { Pressable, StyleSheet, Text, View } from "react-native";
import { CancelFilled } from "../../assets/icons/CancelFilled";
import { Chevron } from "../../assets/icons/Chevron";
import { SchoolLine } from "../../assets/icons/SchoolLine";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { branchLabel } from "../../utils/teaching";

const Down = ({ color }) => <Chevron width={14} height={14} color={color} style={{ flexShrink: 0, transform: [{ rotate: "-90deg" }] }} />;

/** Which school the page shows, and the way to change it. Filled in while it is one. */
export function SchoolSwitch({ branch, onPress }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const color = branch ? c.onPrimary : c.textPrimary;
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={`Choose school, now ${branch ? branchLabel(branch) || "one school" : "all schools"}`}
      style={({ pressed }) => [styles.school, branch && styles.schoolOn, pressed && styles.pressed]}
    >
      <SchoolLine width={20} height={20} color={branch ? c.onPrimary : c.accentIcon} />
      <Text style={[styles.schoolText, { color }]} numberOfLines={1} maxFontSizeMultiplier={1.3}>
        {branch ? branch.abbreviation || branch.name || "One school" : "All schools"}
      </Text>
      <Down color={color} />
    </Pressable>
  );
}

/** Opens a choice; once something is chosen, its cross goes back to all. */
function Filter({ name, value, all, onPress, onClear }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const color = value ? c.primaryText : c.textSecondary;
  return (
    <View style={[styles.filter, value && styles.filterOn]}>
      <Pressable
        onPress={onPress}
        hitSlop={{ top: 4, bottom: 4 }}
        accessibilityRole="button"
        accessibilityLabel={`Choose ${name}, now ${value ?? all}`}
        style={({ pressed }) => [styles.choice, pressed && styles.pressed]}
      >
        <Text style={[styles.filterText, { color }]} numberOfLines={1} maxFontSizeMultiplier={1.3}>
          {value ?? all}
        </Text>
        {value ? null : <Down color={color} />}
      </Pressable>
      {value ? (
        <Pressable
          onPress={onClear}
          hitSlop={{ top: 4, bottom: 4, right: 4 }}
          accessibilityRole="button"
          accessibilityLabel={`Show ${all.toLowerCase()}`}
          style={({ pressed }) => [styles.clear, pressed && styles.pressed]}
        >
          <CancelFilled width={18} height={18} color={color} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** Narrows the page to a class, a semester, or both. `onPick` gets "class" or "semester", `onClear` too. */
export function ScheduleFilters({ className, semester, onPick, onClear }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.filters}>
      <Filter name="class" value={className} all="All classes" onPress={() => onPick("class")} onClear={() => onClear("class")} />
      <Filter name="semester" value={semester} all="All semesters" onPress={() => onPick("semester")} onClear={() => onClear("semester")} />
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    pressed: { opacity: 0.7 },
    school: {
      flexShrink: 1,
      minWidth: 0,
      height: 44,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingHorizontal: 14,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
    },
    schoolOn: { backgroundColor: c.primary, borderColor: c.primary },
    schoolText: { flexShrink: 1, fontFamily: "Poppins_600SemiBold", fontSize: 14 },
    filters: { flexDirection: "row", alignItems: "center", gap: 8 },
    // As wide as its words need, and what is left over is shared.
    filter: {
      flexGrow: 1,
      flexShrink: 1,
      minWidth: 128,
      height: 40,
      flexDirection: "row",
      alignItems: "center",
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
    },
    choice: {
      flexGrow: 1,
      flexShrink: 1,
      minWidth: 0,
      height: "100%",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 6,
      paddingHorizontal: 14,
    },
    filterOn: { backgroundColor: c.primarySoft, borderColor: c.primaryBorder },
    filterText: { flexShrink: 1, fontFamily: "Poppins_500Medium", fontSize: 13 },
    clear: { flexShrink: 0, height: "100%", justifyContent: "center", paddingRight: 11, marginLeft: -6 },
  });
