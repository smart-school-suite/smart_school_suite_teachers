import { StyleSheet, Text } from "react-native";
import { useColors } from "../../theme/ThemeScope";
import { standing } from "../../utils/schoolRecords";

/** Whether the teacher's account is open at a school: "Active", "Not activated" or "Deactivated". */
export default function StandingPill({ record }) {
  const c = useColors();
  const { label, tone } = standing(record);
  const colors = { ok: [c.okBg, c.okText], warn: [c.warnSoft, c.warnText], danger: [c.dangerSoft, c.dangerStrong] }[tone];
  return <Text style={[styles.pill, { backgroundColor: colors[0], color: colors[1] }]}>{label}</Text>;
}

const styles = StyleSheet.create({
  pill: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 11,
    lineHeight: 17,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    overflow: "hidden",
  },
});
