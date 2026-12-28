import { Skeleton } from "moti/skeleton";
import { View } from "react-native";
import { useColors } from "../../theme/ThemeScope";

/** Placeholder for the Semester tab while it loads: the current semester's card, then the list. */
export default function SemesterScreenSkeleton() {
  const mode = useColors().scheme;
  return (
    <View style={{ gap: 20 }} accessibilityLabel="Loading" accessibilityRole="progressbar">
      <Skeleton colorMode={mode} width="100%" height={340} radius={20} />
      <View style={{ gap: 10 }}>
        <Skeleton colorMode={mode} width={120} height={18} />
        <Skeleton colorMode={mode} width="100%" height={160} radius={20} />
      </View>
    </View>
  );
}
