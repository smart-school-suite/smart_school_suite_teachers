import X from "lucide-react-native/icons/x";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, FadeOut, LinearTransition } from "react-native-reanimated";
import { MOTION, MOTION_FAST } from "../../constants/motion";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { dayLabel, hoursLabel, rangeLabel, timesByDay } from "../../utils/preferredTimes";

/**
 * Preferred times as a week: each day with its times. With `onRemove(time)`
 * each time can be taken out with its cross.
 */
export default function DayTimes({ times, onRemove }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const layout = LinearTransition.duration(MOTION);
  return (
    <View style={styles.card}>
      {timesByDay(times).map((day, i) => (
        <Animated.View
          key={day.day}
          layout={layout}
          entering={FadeIn.duration(MOTION)}
          exiting={FadeOut.duration(MOTION_FAST)}
          style={[styles.day, i > 0 && styles.divider]}
        >
          <View style={styles.dayHead}>
            <Text style={styles.dayName}>{dayLabel(day.day)}</Text>
            <Text style={styles.dayHours}>{hoursLabel(day.minutes)}</Text>
          </View>
          <View style={styles.times}>
            {day.times.map((time) => (
              <Animated.View
                key={time.start_time}
                layout={layout}
                exiting={FadeOut.duration(MOTION_FAST)}
                style={[styles.time, onRemove && styles.removable]}
              >
                <Text style={styles.timeText}>{rangeLabel(time)}</Text>
                {onRemove ? (
                  <Pressable
                    onPress={() => onRemove(time)}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${dayLabel(day.day)} ${rangeLabel(time)}`}
                    style={({ pressed }) => [styles.remove, pressed && { opacity: 0.6 }]}
                  >
                    <X size={16} color={c.primaryText} />
                  </Pressable>
                ) : null}
              </Animated.View>
            ))}
          </View>
        </Animated.View>
      ))}
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    card: { borderRadius: 16, borderWidth: 1, borderColor: c.border, overflow: "hidden" },
    day: { flexDirection: "row", gap: 12, paddingVertical: 12, paddingHorizontal: 14 },
    divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
    dayHead: { width: 92 },
    dayName: { fontFamily: "Poppins_600SemiBold", fontSize: 14, lineHeight: 20, color: c.textPrimary },
    dayHours: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: c.textSecondary },
    times: { flex: 1, flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "flex-end" },
    time: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      minHeight: 36,
      paddingHorizontal: 12,
      borderRadius: 999,
      backgroundColor: c.primarySoft,
    },
    removable: { paddingRight: 4 },
    remove: { width: 28, height: 28, alignItems: "center", justifyContent: "center" },
    timeText: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.primaryText },
  });
