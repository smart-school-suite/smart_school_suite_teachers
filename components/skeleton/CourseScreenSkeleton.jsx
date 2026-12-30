import { Skeleton } from "moti/skeleton";
import { View } from "react-native";
import { useColors } from "../../theme/ThemeScope";

/** The search field, a semester's title and its course cards. */
export default function CourseScreenSkeleton() {
  const mode = useColors().scheme;
  return (
    <View style={{ gap: 16 }} accessibilityLabel="Loading your courses">
      <Skeleton colorMode={mode} width="100%" height={48} radius={14} />
      <Skeleton colorMode={mode} width={150} height={24} />
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} colorMode={mode} width="100%" height={300} radius={24} />
      ))}
    </View>
  );
}
