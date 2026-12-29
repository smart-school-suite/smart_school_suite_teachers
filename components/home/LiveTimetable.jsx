import { Skeleton } from "moti/skeleton";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import { CalendarCheckLine } from "../../assets/icons/CalendarCheckLine";
import { CheckFilled } from "../../assets/icons/CheckFilled";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { useNow } from "../../hooks/useNow";
import { compareDay, getDaySchedule } from "../../utils/schedule";
import { courseLectures } from "../../utils/scheduleData";
import { dutiesOn, dutiesSummary } from "../../utils/teaching";
import { isResit, timetablePath } from "../../utils/examTimetable";
import DateWheel from "../schedule/DateWheel";
import { describeApiError } from "../../utils/safe";
import SectionHeader from "./SectionHeader";
import TimetableCard from "./TimetableCard";

const GAP = 12;

function Notice({ title, message, onRetry }) {
  const styles = useThemedStyles(makeStyles);
  const p = useColors();
  return (
    <View style={styles.empty}>
      <CalendarCheckLine width={28} height={28} color={p.textMuted} />
      <Text style={styles.emptyTitle}>{title}</Text>
      {message ? <Text style={styles.emptyText}>{message}</Text> : null}
      {onRetry ? (
        <Pressable
          onPress={onRetry}
          accessibilityRole="button"
          style={({ pressed }) => [styles.retry, pressed && { backgroundColor: p.primaryPressed }]}
        >
          <Text style={styles.retryText}>Try again</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function Loading({ width }) {
  const mode = useColors().scheme;
  return (
    <View style={{ gap: 12 }} accessibilityLabel="Loading your lectures">
      <Skeleton colorMode={mode} height={92} width="100%" radius={18} />
      <View style={{ flexDirection: "row", gap: GAP }}>
        <Skeleton colorMode={mode} height={150} width={width} radius={20} />
        <Skeleton colorMode={mode} height={150} width={60} radius={20} />
      </View>
    </View>
  );
}

/**
 * Home's schedule: the same curved date wheel as the Schedule (kept within
 * the semester) and the chosen day's lectures and exam papers as compact cards. For today,
 * statuses, countdowns and progress update live, and the cards scroll to
 * the one that matters now. Tapping one opens its details.
 *
 * `query` is useTeacherTimetable's result.
 */
export default function LiveTimetable({ query }) {
  const styles = useThemedStyles(makeStyles);
  const { semester, semesterId, agenda, published, isLoading, isError, error, refetch } = query;

  let body;
  if (isLoading) body = <Loading width={280} />;
  else if (isError && !semester) {
    // A compact card: the full-page error would push the rest of Home away.
    const { title, message } = describeApiError(error);
    body = <Notice title={title} message={message} onRetry={() => refetch()} />;
  }
  else if (!semester) body = <Notice title="No timetable yet" message="Your lectures will show here once your school gives you classes to teach." />;

  if (body) {
    return (
      <View style={styles.section}>
        <SectionHeader title="Teacher schedule" />
        {body}
      </View>
    );
  }

  return (
    <Lectures
      // A different semester starts the wheel afresh.
      key={semesterId}
      agenda={agenda}
      semester={semester}
      published={published}
    />
  );
}

function Lectures({ agenda, semester, published }) {
  const styles = useThemedStyles(makeStyles);
  const p = useColors();
  const router = useRouter();
  const now = useNow(15000);
  const { width: screenWidth } = useWindowDimensions();
  const cardWidth = Math.min(Math.round(screenWidth * 0.78), 330);
  const [selected, setSelected] = useState(() => semester.clamp(new Date()));
  const goToday = () => setSelected(semester.clamp(new Date()));
  const hasLectures = useCallback(
    (d) => semester.contains(d) && dutiesOn(agenda, d).length > 0,
    [agenda, semester],
  );

  const isToday = compareDay(selected, now) === 0;
  const items = useMemo(
    () => getDaySchedule(dutiesOn(agenda, selected), selected, now),
    [agenda, selected, now],
  );

  const ongoing = items.find((i) => i.status === "ongoing");
  const next = items.find((i) => i.status === "next");
  const focus = isToday ? ongoing ?? next : null;
  const focusIndex = focus ? items.indexOf(focus) : 0;

  // Keep the lecture that matters in view: when the day changes and when one
  // starts or ends (focus moves), not on every tick.
  const listRef = useRef(null);
  const dayKey = selected.toDateString();
  useEffect(() => {
    const t = setTimeout(
      () => listRef.current?.scrollTo({ x: Math.max(0, focusIndex) * (cardWidth + GAP), animated: true }),
      50,
    );
    return () => clearTimeout(t);
  }, [dayKey, focusIndex, cardWidth]);

  const open = (item) =>
    item.paper
      ? router.push(timetablePath(item.exam_id, isResit(item)))
      : SheetManager.show("lecture-sheet", {
          payload: { lecture: item, week: courseLectures(agenda.week, item.course_id), scheme: p.scheme },
        });

  const dayName = selected.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" });
  const caption = `${dayName} · ${dutiesSummary(items) || "No lectures"}`;
  const canGoToday = !isToday && semester.contains(new Date());

  return (
    <View style={styles.section}>
      <SectionHeader
        title="Teacher schedule"
        caption={published || items.length ? caption : `${semester.name} timetable`}
        actionLabel={canGoToday ? "Today" : undefined}
        onAction={goToday}
      />

      <DateWheel
        selected={selected}
        onSelect={setSelected}
        now={now}
        hasLectures={hasLectures}
        minDate={semester.start}
        maxDate={semester.end}
      />

      {!published && !items.length ? (
        <Notice
          title="Timetable not published yet"
          message={`Your school hasn't published the ${semester.name} timetable. Check back soon.`}
        />
      ) : items.length ? (
        <>
          {/* Only once the day is over: while a lecture is on or coming up,
              its card says so. */}
          {isToday && !ongoing && !next ? (
            <View style={styles.banner}>
              <CheckFilled width={16} height={16} color={p.success} />
              <Text style={styles.bannerText} numberOfLines={1}>
                All done for today
              </Text>
            </View>
          ) : null}
          <ScrollView
            key={dayKey}
            ref={listRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={cardWidth + GAP}
            decelerationRate="fast"
            style={styles.rail}
            contentContainerStyle={styles.railContent}
          >
            {items.map((item) => (
              <TimetableCard key={item.id} item={item} width={cardWidth} isToday={isToday} onPress={() => open(item)} />
            ))}
          </ScrollView>
        </>
      ) : (
        <Notice title="No lectures scheduled" message="Enjoy your free day — pick another day to see its lectures." />
      )}
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
  section: { gap: 12 },
  // The cards run to the screen's edges, past the page padding.
  rail: { marginHorizontal: -20 },
  railContent: { columnGap: GAP, paddingHorizontal: 20, alignItems: "stretch" },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: c.successBorder,
    backgroundColor: c.successSoft,
  },
  bannerText: { fontFamily: "Poppins_500Medium", fontSize: 13, flexShrink: 1, color: c.successText },
  empty: {
    alignItems: "center",
    gap: 6,
    paddingVertical: 24,
    paddingHorizontal: 24,
    borderRadius: 20,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: c.border,
    backgroundColor: c.card,
  },
  emptyTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.textPrimary, textAlign: "center" },
  retry: {
    marginTop: 8,
    height: 44,
    paddingHorizontal: 22,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.primary,
  },
  retryText: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: "#ffffff" },
  emptyText: {
    fontFamily: "Poppins_400Regular",
    fontSize: 13,
    textAlign: "center",
    color: c.scheme === "dark" ? c.textSecondary : c.textMuted,
  },
  });
