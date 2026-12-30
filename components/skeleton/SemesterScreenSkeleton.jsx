import { View } from "react-native";
import { useColors } from "../../theme/ThemeScope";

/** Still placeholders while the Semester tab, or a semester's times, load. */
function Blocks({ sizes }) {
  const c = useColors();
  return (
    <View style={{ gap: 12 }} accessibilityLabel="Loading" accessibilityRole="progressbar">
      {sizes.map(([width, height], i) => (
        <View key={i} style={{ width, height, borderRadius: Math.min(16, height / 2), backgroundColor: c.chip }} />
      ))}
    </View>
  );
}

const SCREEN = [["100%", 48], ["100%", 46], [180, 20], ["100%", 260], ["100%", 260]];
const MATERIALS = [["100%", 82], ["100%", 82], ["100%", 82], ["100%", 82]];
const TIMES = [["70%", 20], ["100%", 40], ["100%", 420]];

export default function SemesterScreenSkeleton() {
  return <Blocks sizes={SCREEN} />;
}
export const MaterialsSkeleton = () => <Blocks sizes={MATERIALS} />;
export const PreferredTimesSkeleton = () => <Blocks sizes={TIMES} />;
