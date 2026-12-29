import { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { Tick } from "../../assets/icons/Tick";
import { MOTION_FAST } from "../../constants/motion";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { cellKey, clock, dayLabel, rangeLabel } from "../../utils/preferredTimes";

// The week as a grid: a column per day, a row per teaching period. A cell is
// ticked by a tap; a day's or a period's own heading ticks the whole of it.

const TIME_WIDTH = 40;
const GAP = 4;

/** The day headings, on their own so the page can keep them in view while scrolling. */
export function DayHeadings({ days, onToggleDay }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={[styles.row, styles.headings]}>
      <View style={{ width: TIME_WIDTH }} />
      {days.map((day) => (
        <Pressable
          key={day}
          onPress={() => onToggleDay(day)}
          accessibilityRole="button"
          accessibilityLabel={`All of ${dayLabel(day)}`}
          style={({ pressed }) => [styles.heading, pressed && styles.pressed]}
        >
          <Text style={styles.headingText} maxFontSizeMultiplier={1.2}>
            {dayLabel(day).slice(0, 3)}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const Cell = memo(function Cell({ day, index, period, ticked, busy, onToggle }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const label = `${dayLabel(day)} ${rangeLabel(period)}`;
  if (busy) {
    return (
      <View style={[styles.cell, styles.busy]} accessible accessibilityLabel={`${label}, you have a lesson`}>
        <View style={styles.busyDash} />
      </View>
    );
  }
  return (
    <Pressable
      onPress={() => onToggle(day, index)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: ticked }}
      aria-checked={ticked}
      accessibilityLabel={label}
      style={{ flex: 1 }}
    >
      {({ pressed }) => (
        <Animated.View
          style={[
            styles.cell,
            ticked ? styles.ticked : styles.empty,
            { transform: [{ scale: pressed ? 0.92 : 1 }] },
            styles.motion,
          ]}
        >
          <Animated.View style={[{ opacity: ticked ? 1 : 0 }, styles.motion]}>
            <Tick width={16} height={16} color={c.onPrimary} />
          </Animated.View>
        </Animated.View>
      )}
    </Pressable>
  );
});

export default function PeriodGrid({ days, periods, cells, busy, onToggle, onTogglePeriod }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={{ gap: GAP }}>
      {periods.map((period, index) => {
        const { time, period: half } = clock(period.start_time);
        return (
          <View key={period.start_time} style={styles.row}>
            <Pressable
              onPress={() => onTogglePeriod(index)}
              accessibilityRole="button"
              accessibilityLabel={`${rangeLabel(period)} every weekday`}
              style={({ pressed }) => [styles.time, pressed && styles.pressed]}
            >
              <Text style={styles.timeText} maxFontSizeMultiplier={1.2}>
                {time}
              </Text>
              <Text style={styles.timeHalf} maxFontSizeMultiplier={1.2}>
                {half}
              </Text>
            </Pressable>
            {days.map((day) => {
              const key = cellKey(day, index);
              return (
                <Cell
                  key={day}
                  day={day}
                  index={index}
                  period={period}
                  ticked={cells.has(key)}
                  busy={busy.has(key)}
                  onToggle={onToggle}
                />
              );
            })}
          </View>
        );
      })}
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    row: { flexDirection: "row", gap: GAP },
    headings: { paddingVertical: 6, backgroundColor: c.page },
    heading: { flex: 1, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
    headingText: { fontFamily: "Poppins_600SemiBold", fontSize: 12, color: c.textPrimary },
    pressed: { backgroundColor: c.primarySoft },
    time: { width: TIME_WIDTH, height: 46, borderRadius: 10, justifyContent: "center" },
    timeText: { fontFamily: "Poppins_600SemiBold", fontSize: 12, lineHeight: 16, color: c.textPrimary },
    timeHalf: { fontFamily: "Poppins_400Regular", fontSize: 10, lineHeight: 13, color: c.textSecondary },
    cell: { flex: 1, height: 46, borderRadius: 10, borderWidth: 1, alignItems: "center", justifyContent: "center" },
    empty: { backgroundColor: c.card, borderColor: c.border },
    ticked: { backgroundColor: c.primary, borderColor: c.primary },
    motion: {
      transitionProperty: ["backgroundColor", "borderColor", "opacity", "transform"],
      transitionDuration: MOTION_FAST,
      transitionTimingFunction: "ease-out",
    },
    busy: { backgroundColor: c.freeTile, borderColor: "transparent" },
    busyDash: { width: 12, height: 2, borderRadius: 1, backgroundColor: c.textMuted },
  });
