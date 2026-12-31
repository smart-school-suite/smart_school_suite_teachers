import { StyleSheet, View } from "react-native";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";

/** How many of the marks are in, as a bar. Green once they all are. */
export default function MarkProgress({ marked, total }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const done = total > 0 && marked >= total;
  return (
    <View style={[styles.track, done && { backgroundColor: c.successTrack }]}>
      <View style={[styles.bar, { width: `${total ? (marked / total) * 100 : 0}%` }, done && { backgroundColor: c.success }]} />
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    track: { height: 6, borderRadius: 3, overflow: "hidden", backgroundColor: c.primaryTrack },
    bar: { height: 6, borderRadius: 3, backgroundColor: c.primary },
  });
