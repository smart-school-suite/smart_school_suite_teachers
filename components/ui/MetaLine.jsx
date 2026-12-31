import { StyleSheet, Text, View } from "react-native";
import { Level } from "../../assets/icons/Level";
import { SchoolLine } from "../../assets/icons/SchoolLine";
import { useColors } from "../../theme/ThemeScope";
import { branchLabel, classesLine } from "../../utils/teaching";

/** A line of plain information beside its icon. Long names wrap once, so a branch's abbreviation or a class's level still shows. */
export function MetaLine({ Icon, label, value, color }) {
  const c = useColors();
  if (!value) return null;
  const tint = color ?? c.textSecondary;
  return (
    <View style={styles.line} accessible accessibilityLabel={`${label}: ${value}`}>
      <Icon width={16} height={16} color={tint} style={styles.icon} />
      <Text style={[styles.text, { color: tint }]} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

/** The school branch an item comes from, beside a school icon. Nothing without one. */
export const BranchLine = ({ branch, ...rest }) => (
  <MetaLine Icon={SchoolLine} label="School branch" value={branchLabel(branch)} {...rest} />
);

/** The class or classes an item is for: "Software Engineering, Level 100". */
export const ClassLine = ({ classes, ...rest }) => (
  <MetaLine Icon={Level} label="Class" value={classesLine(classes)} {...rest} />
);

const styles = StyleSheet.create({
  line: { flexDirection: "row", alignItems: "flex-start", gap: 6, minWidth: 0 },
  // Centred on the first line of text.
  icon: { flexShrink: 0, marginTop: 1.5 },
  text: { flexShrink: 1, fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 19 },
});
