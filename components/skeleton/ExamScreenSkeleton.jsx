import { Skeleton } from "moti/skeleton";
import { View } from "react-native";
import { useColors } from "../../theme/ThemeScope";

/** The search box, then cards, while the exams load. */
export const ExamScreenSkeleton = () => {
  const mode = useColors().scheme;
  return (
    <View style={{ gap: 16 }} accessibilityLabel="Loading your exams">
      <Skeleton colorMode={mode} width="100%" height={48} radius={14} />
      <Skeleton colorMode={mode} width={150} height={20} />
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} colorMode={mode} width="100%" height={270} radius={24} />
      ))}
    </View>
  );
};

/** The students of a mark sheet while they load. */
export const MarkSheetSkeleton = () => {
  const mode = useColors().scheme;
  return (
    <View style={{ gap: 12 }} accessibilityLabel="Loading the students">
      <Skeleton colorMode={mode} width="100%" height={48} radius={14} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Skeleton key={i} colorMode={mode} width="100%" height={76} radius={20} />
      ))}
    </View>
  );
};
