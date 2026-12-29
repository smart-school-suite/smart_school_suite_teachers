import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import Animated, { FadeIn, LinearTransition } from "react-native-reanimated";
import DayTimes from "../../components/semester/DayTimes";
import Button from "../../components/ui/Button";
import Sheet from "../../components/ui/Sheet";
import { MOTION } from "../../constants/motion";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { cellsFrom, hoursLabel, minutesOf, timesFrom, timesSummary } from "../../utils/preferredTimes";
import { semesterLabel } from "../../utils/courseData";
import { branchLabel, classLabel } from "../../utils/teaching";

/**
 * Take the times of another semester. Choosing one previews what would come
 * over: only this school's periods, and never over the teacher's lessons.
 * Payload: { sources, periods, busy, replaces, onUse(cells) }.
 */
export default function CopyTimesSheet({ sheetId, payload }) {
  const { sources = [], periods = [], busy, replaces = false, onUse } = payload ?? {};
  const [chosenId, setChosenId] = useState(sources.length === 1 ? sources[0].id : null);
  const chosen = sources.find((s) => s.id === chosenId);
  const cells = useMemo(() => cellsFrom(chosen?.times, periods, busy), [chosen, periods, busy]);
  const use = async () => {
    await SheetManager.hide(sheetId);
    onUse?.(cells);
  };
  return (
    <Sheet
      id={sheetId}
      title="Copy times"
      subtitle="From another semester. You can still change them before saving."
      footer={<Button label={replaces ? "Replace my times" : "Use these times"} disabled={!cells.size} onPress={use} />}
    >
      <View style={{ gap: 10 }} accessibilityRole="radiogroup">
        {sources.map((source) => (
          <Source
            key={source.id}
            source={source}
            chosen={source.id === chosenId}
            times={source.id === chosenId ? timesFrom(cells, periods) : null}
            onPress={() => setChosenId(source.id)}
          />
        ))}
      </View>
    </Sheet>
  );
}

function Source({ source, chosen, times, onPress }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const title = classLabel(source) || "Specialty";
  const lost = times ? minutesOf(source.times) - minutesOf(times) : 0;
  return (
    <Animated.View layout={LinearTransition.duration(MOTION)} style={[styles.source, chosen && styles.chosen]}>
      <Pressable
        onPress={onPress}
        accessibilityRole="radio"
        accessibilityState={{ checked: chosen }}
        aria-checked={chosen}
        accessibilityLabel={`${title}, ${semesterLabel(source.semester_name)}, ${timesSummary(source.times)}`}
        style={({ pressed }) => [styles.head, pressed && { backgroundColor: c.pressed }]}
      >
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.meta}>{[semesterLabel(source.semester_name), source.school_year].filter(Boolean).join(" · ")}</Text>
          <Text style={styles.meta}>{branchLabel(source.school_branch)}</Text>
          <Text style={styles.summary}>{timesSummary(source.times)}</Text>
        </View>
        <View style={[styles.radio, chosen && { borderColor: c.primary }]}>{chosen ? <View style={styles.dot} /> : null}</View>
      </Pressable>
      {times ? (
        <Animated.View entering={FadeIn.duration(MOTION)} style={styles.preview}>
          {times.length ? <DayTimes times={times} /> : null}
          {lost > 0 ? (
            <Text style={styles.note}>
              {times.length
                ? `${hoursLabel(lost)} left out: outside this school’s periods, or you have a lesson then.`
                : "None of these times fit this school’s periods and your lessons."}
            </Text>
          ) : null}
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    source: { borderRadius: 16, borderWidth: 1, borderColor: c.border, overflow: "hidden" },
    chosen: { borderColor: c.primary },
    head: { flexDirection: "row", alignItems: "flex-start", gap: 12, padding: 14 },
    title: { fontFamily: "Poppins_600SemiBold", fontSize: 14, lineHeight: 21, color: c.textPrimary },
    meta: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: c.textSecondary },
    summary: { fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 20, color: c.primaryText, marginTop: 4 },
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
    preview: { gap: 8, paddingHorizontal: 14, paddingBottom: 14 },
    note: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: c.textSecondary },
  });
