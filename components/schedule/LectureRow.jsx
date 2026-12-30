import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import Svg, { Line } from "react-native-svg";
import { BookLine } from "../../assets/icons/BookLine";
import { CheckFilled } from "../../assets/icons/CheckFilled";
import { CalendarLine } from "../../assets/icons/CalendarLine";
import { ClockLine } from "../../assets/icons/ClockLine";
import { Hash } from "../../assets/icons/Hash";
import { Location } from "../../assets/icons/Location";
import { Star } from "../../assets/icons/Star";
import { MOTION } from "../../constants/motion";
import { tagTone } from "../../theme/palette";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { formatClock, formatCountdown, formatDuration } from "../../utils/schedule";
import { TAG_COLORS } from "../../utils/tagColors";
import { classesLine, sharedLesson } from "../../utils/teaching";
import { JointCount, JointPill, PaperPills } from "../course/courseParts";
import Pill from "../home/Pill";
import { BranchLine, ClassLine } from "../ui/MetaLine";

// A live lecture keeps the normal card and border (red would feel urgent);
// only its Live tag says so, and its progress runs in calm green. The next
// one is outlined in primary; finished ones fade. Colours come from the
// theme scope (light outside one, e.g. on Home).
const statusStyles = (p) => ({
  ongoing: { border: p.border, pill: { label: "Live", color: p.liveText, backgroundColor: p.liveSoft, live: true } },
  next: { border: p.primaryBorder, pill: { label: "Up next", color: p.primaryText, backgroundColor: p.primarySoft } },
  upcoming: { border: p.border, pill: null },
  done: { border: p.border, pill: { label: "Done", color: p.textMuted, backgroundColor: p.cardMuted } },
});

// Rows slide in when a day opens.
const entering = () => FadeInDown.duration(MOTION);

/** "10:00 AM" -> ["10:00", "AM"], so the time column can stay narrow. */
const clockParts = (date) => {
  const [time, period] = formatClock(date).split(" ");
  return { time, period };
};

function Time({ date, strong, color }) {
  const styles = useThemedStyles(makeStyles);
  const { time, period } = clockParts(date);
  return (
    <View style={styles.time}>
      <Text style={[strong ? styles.timeStrong : styles.timeSoft, { color }]} numberOfLines={1} maxFontSizeMultiplier={1.3}>
        {time}
      </Text>
      <Text style={styles.period} numberOfLines={1} maxFontSizeMultiplier={1.3}>
        {period}
      </Text>
    </View>
  );
}

/** A dashed line that stretches to whatever height the row takes. */
function Dashes({ color }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.dashes}>
      {/* Absolutely placed, so the line takes the row's height instead of setting it. */}
      <View style={StyleSheet.absoluteFill}>
        <Svg width={2} height="100%">
          <Line x1={1} y1={0} x2={1} y2="100%" stroke={color} strokeWidth={1.5} strokeDasharray="3 4" strokeLinecap="round" />
        </Svg>
      </View>
    </View>
  );
}

/** "Ends in 25 min" / "Starts in 40 min", only for today. */
function Countdown({ item, status }) {
  const styles = useThemedStyles(makeStyles);
  const p = useColors();
  if (status === "ongoing") return <Text style={[styles.countdown, { color: p.successText }]}>Ends {formatCountdown(item.msToEnd)}</Text>;
  if (status === "next") return <Text style={[styles.countdown, { color: p.primaryText }]}>Starts {formatCountdown(item.msToStart)}</Text>;
  return null;
}

/**
 * One lecture: its times down the left with a dashed line between them, and
 * the lecture in a card. `item` comes from getDaySchedule; statuses only show
 * for today. Long names wrap or truncate; nothing pushes the layout out.
 *
 * Exam papers use the same row, tagged with what they are to the teacher;
 * `showCredit` adds the course credit, and `showBranch` false leaves out the
 * school when the page already says which it is. Without `onPress` the card is not a
 * button.
 */
export function LectureRow({ item, isToday, onPress, showCredit = false, showBranch = true }) {
  const styles = useThemedStyles(makeStyles);
  const p = useColors();
  const status = isToday ? item.status : "upcoming";
  const statuses = statusStyles(p);
  const v = statuses[status] ?? statuses.upcoming;
  const done = status === "done";
  const fg = done ? p.textMuted : p.textPrimary;
  const sub = done ? p.textMuted : p.textSecondary;
  const live = status === "ongoing";

  return (
    <Animated.View entering={entering()} style={styles.row}>
      <View style={styles.rail}>
        <Time date={item.start} strong color={fg} />
        <Dashes color={live ? p.successRail : p.border} />
        <Time date={item.end} color={p.textMuted} />
      </View>

      <Pressable
        onPress={onPress}
        disabled={!onPress}
        accessibilityRole={Platform.OS === "web" || !onPress ? undefined : "button"}
        accessibilityLabel={`${item.course_title}${item.is_joint ? ", joint course" : ""}, ${formatClock(item.start)} to ${formatClock(item.end)}${item.hall_name ? ` in ${item.hall_name}` : ""}${classesLine(item.classes) ? `, ${classesLine(item.classes)}` : ""}${item.semester ? `, ${item.semester}` : ""}`}
        accessibilityHint={!onPress ? undefined : item.paper ? "Opens the exam timetable" : "Shows the lecture details"}
        style={({ pressed }) => [
          styles.card,
          { borderColor: v.border, borderWidth: status === "next" ? 1.5 : 1 },
          done && styles.cardDone,
          pressed && styles.cardPressed,
        ]}
      >
        <View style={styles.topRow}>
          <View style={styles.tags}>
            {item.types?.map((t) => {
              const tone = tagTone(t, p);
              return (
                <Pill
                  key={t.id}
                  label={t.label}
                  color={done ? p.textMuted : tone.color}
                  backgroundColor={done ? p.cardMuted : tone.backgroundColor}
                />
              );
            })}
            {item.isLab ? <Pill label="Lab" {...tagTone(TAG_COLORS.slate, p)} /> : null}
            {item.is_joint ? <JointPill /> : null}
            <PaperPills paper={item} />
          </View>
          {isToday && v.pill ? (
            <Pill
              {...v.pill}
              icon={done ? <CheckFilled width={12} height={12} color={p.textMuted} /> : null}
              style={styles.status}
            />
          ) : null}
        </View>

        <Text style={[styles.title, { color: fg }]} numberOfLines={2}>
          {item.course_title}
        </Text>

        <View style={styles.meta}>
          {item.course_code ? (
            <View style={styles.inline}>
              <Hash width={16} height={16} color={sub} style={styles.icon} />
              <Text style={[styles.metaText, { color: sub }]} numberOfLines={1}>
                {item.course_code}
              </Text>
            </View>
          ) : null}
          {showCredit && item.course_credit != null ? (
            <View style={styles.inline}>
              <Star width={16} height={16} color={sub} style={styles.icon} />
              <Text style={[styles.metaText, { color: sub }]} numberOfLines={1}>
                {`${item.course_credit} ${Number(item.course_credit) === 1 ? "credit" : "credits"}`}
              </Text>
            </View>
          ) : null}
          {item.semester ? (
            <View style={styles.inline}>
              <CalendarLine width={16} height={16} color={sub} style={styles.icon} />
              <Text style={[styles.metaText, { color: sub }]} numberOfLines={1}>
                {item.semester}
              </Text>
            </View>
          ) : null}
          {item.hall_name ? (
            <View style={[styles.inline, styles.shrink]}>
              <Location width={16} height={16} color={sub} style={styles.icon} />
              <Text style={[styles.metaText, { color: sub }]} numberOfLines={1}>
                {item.hall_name}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.footer}>
          <View style={styles.grow}>
            {sharedLesson(item) ? <JointCount classes={item.classes} faded={done} /> : <ClassLine classes={item.classes} color={fg} />}
          </View>
          <View style={styles.inline}>
            <ClockLine width={16} height={16} color={sub} style={styles.icon} />
            <Text style={[styles.metaText, { color: sub }]} numberOfLines={1}>
              {formatDuration(item.minutes)}
            </Text>
          </View>
        </View>
        {showBranch ? <BranchLine branch={item.school_branch} color={sub} /> : null}

        {isToday && (live || status === "next") ? (
          <View style={styles.progressRow}>
            <Countdown item={item} status={status} />
            {live ? (
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${Math.round((item.progress ?? 0) * 100)}%` }]} />
              </View>
            ) : null}
          </View>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

/** Where `now` sits against a free period: before, during or after. */
const gapStatus = (item, now, isToday) => {
  if (!isToday || !now) return "upcoming";
  if (now >= item.end) return "done";
  if (now >= item.start) return "ongoing";
  return "upcoming";
};

/**
 * A free period between lectures: how long it lasts and when it ends. Today,
 * the one under way says "Now" and counts down; those already over fade.
 */
export function FreeRow({ item, now, isToday }) {
  const styles = useThemedStyles(makeStyles);
  const p = useColors();
  const status = gapStatus(item, now, isToday);
  const live = status === "ongoing";
  const done = status === "done";
  // Non-breaking spaces keep "until 1:00 PM" together when the line wraps.
  const until = `until ${formatClock(item.end).replace(" ", "\u00a0")}`;
  const detail = live ? `Ends ${formatCountdown(item.end - now)}` : `${formatDuration(item.minutes)} · ${until}`;

  return (
    <Animated.View entering={entering()} style={styles.row}>
      <View style={styles.rail}>
        <Time date={item.start} color={done ? p.textMuted : p.textSecondary} />
        <Dashes color={done ? p.border : p.freeRail} />
        <Time date={item.end} color={p.textMuted} />
      </View>
      <View
        style={[styles.gap, done && styles.gapDone]}
        accessible
        accessibilityLabel={`Free period, ${formatDuration(item.minutes)}, ${formatClock(item.start)} to ${formatClock(item.end)}${live ? ", now" : ""}`}
      >
        <View style={styles.gapTile}>
          <BookLine width={20} height={20} color={p.freeIcon} />
        </View>
        <View style={styles.gapBody}>
          <Text style={styles.gapTitle} numberOfLines={1}>
            Free period
          </Text>
          <Text style={[styles.gapDetail, live && { color: p.freeIcon }]} numberOfLines={2}>
            {detail}
          </Text>
          {!live && !done ? (
            <Text style={styles.gapHint} numberOfLines={1}>
              No class scheduled
            </Text>
          ) : null}
        </View>
        {live ? <Pill label="Now" color={p.freeIcon} backgroundColor={p.card} style={styles.status} /> : null}
      </View>
    </Animated.View>
  );
}

const makeStyles = (c) => StyleSheet.create({
  row: { flexDirection: "row", gap: 10 },
  rail: { width: 50, alignItems: "center", paddingVertical: 6 },
  time: { alignItems: "center" },
  timeStrong: { fontFamily: "Poppins_600SemiBold", fontSize: 13, lineHeight: 18 },
  timeSoft: { fontFamily: "Poppins_500Medium", fontSize: 12, lineHeight: 17 },
  period: { fontFamily: "Poppins_500Medium", fontSize: 10, lineHeight: 13, color: c.textMuted },
  dashes: { flex: 1, minHeight: 16, width: 2, marginVertical: 6 },
  card: {
    flex: 1,
    minWidth: 0,
    gap: 10,
    padding: 14,
    borderRadius: 20,
    backgroundColor: c.card,
  },
  cardDone: { backgroundColor: c.cardMuted },
  cardPressed: { backgroundColor: c.pressed },
  topRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  tags: { flex: 1, flexDirection: "row", flexWrap: "wrap", gap: 6 },
  status: { flexShrink: 0 },
  title: { fontFamily: "Poppins_600SemiBold", fontSize: 16, lineHeight: 22 },
  meta: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 14, rowGap: 6 },
  icon: { flexShrink: 0 },
  inline: { flexDirection: "row", alignItems: "center", gap: 6 },
  shrink: { flexShrink: 1, minWidth: 0 },
  grow: { flex: 1, minWidth: 0 },
  metaText: { fontFamily: "Poppins_500Medium", fontSize: 12, flexShrink: 1 },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
  progressRow: { gap: 6 },
  countdown: { fontFamily: "Poppins_600SemiBold", fontSize: 12 },
  track: { height: 4, borderRadius: 2, backgroundColor: c.successTrack, overflow: "hidden" },
  fill: { height: 4, borderRadius: 2, backgroundColor: c.success },
  gap: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 64,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: c.freeBorder,
    backgroundColor: c.freeCard,
  },
  gapDone: { opacity: 0.55 },
  gapTile: { width: 40, height: 40, borderRadius: 12, backgroundColor: c.freeTile, alignItems: "center", justifyContent: "center" },
  gapBody: { flex: 1, minWidth: 0, gap: 1 },
  gapTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 14, lineHeight: 20, color: c.textPrimary },
  gapDetail: { fontFamily: "Poppins_500Medium", fontSize: 12, lineHeight: 17, color: c.textSecondary },
  gapHint: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 17, color: c.textMuted },
});
