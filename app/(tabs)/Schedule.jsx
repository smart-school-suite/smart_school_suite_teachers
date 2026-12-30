import { useRouter } from "expo-router";
import { Skeleton } from "moti/skeleton";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import Animated, { useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import DateWheel from "../../components/schedule/DateWheel";
import { FreeRow, LectureRow } from "../../components/schedule/LectureRow";
import { ScheduleFilters, SchoolSwitch } from "../../components/schedule/ScopeControls";
import { EmptyState, QueryError } from "../../components/ui/QueryState";
import { useSelector } from "react-redux";
import { useTeacherTimetable } from "../../hooks/api/timetable/useTeacherTimetable";
import { useNow } from "../../hooks/useNow";
import { useSchoolScope } from "../../hooks/useSchoolScope";
import { compareDay, formatClock, getDaySchedule, toDateKey } from "../../utils/schedule";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { useStatusBarFor } from "../../theme/useStatusBarFor";
import { courseLectures, isLecture, toSemester, withFreePeriods } from "../../utils/scheduleData";
import { classChoices, oneSemester, schoolChoices, semesterChoices, semesterOn, settle } from "../../utils/scheduleScope";
import { isResit, timetablePath } from "../../utils/examTimetable";
import { branchLabel, classLabel, dutiesOn, dutiesSummary, nextDutyDay } from "../../utils/teaching";

const addDays = (date, n) => {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
};

/** Title shared by every state of the screen. */
function Title() {
  const styles = useThemedStyles(makeStyles);
  return (
    <Text style={styles.title} accessibilityRole="header">
      Schedule
    </Text>
  );
}

function Loading() {
  const mode = useColors().scheme;
  return (
    <View style={{ gap: 16 }} accessibilityLabel="Loading your timetable">
      <Skeleton colorMode={mode} width={180} height={14} />
      <View style={{ flexDirection: "row", gap: 8, justifyContent: "center" }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} colorMode={mode} width={50} height={74} radius={18} />
        ))}
      </View>
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} colorMode={mode} width="100%" height={110} radius={20} />
      ))}
    </View>
  );
}

/**
 * Schedule follows the teacher's dark mode choice, so
 * everything in it reads its colours from this scope.
 */
function ScheduleScreen() {
  return (
    <ThemeScope>
      <ScheduleContent />
    </ThemeScope>
  );
}

/**
 * GET semester-timetable/teacher/schedule -> everything the teacher teaches,
 * at every school. The page opens on all of it; a school, a class and a
 * semester can be chosen, and what no longer fits a choice is dropped (see
 * utils/scheduleScope.js). Shows loading, error and "nothing yet" states
 * around the schedule itself.
 */
function ScheduleContent() {
  const styles = useThemedStyles(makeStyles);
  const palette = useColors();
  useStatusBarFor(palette);
  const user = useSelector((state) => state.auth.user);
  const [schoolId, setSchoolId] = useSchoolScope(user?.id);
  const [filters, setFilters] = useState({ classId: null, semesterKey: null });
  const { allRows, scope, rows, semester, agenda, published, isLoading, isError, error, refetch, isRefetching } =
    useTeacherTimetable(user?.id, { ...filters, schoolId });

  if (semester) {
    const change = (patch) => {
      const next = settle(allRows, { ...scope, ...patch });
      setSchoolId(next.schoolId);
      setFilters({ classId: next.classId, semesterKey: next.semesterKey });
    };
    return (
      <ScheduleView
        duties={agenda}
        semester={semester}
        allRows={allRows}
        rows={rows}
        scope={scope}
        onScope={change}
        published={published}
        refreshing={isRefetching}
        onRefresh={refetch}
      />
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <View style={[styles.top, { flex: 1 }]}>
        <Title />
        {isLoading || !user?.id ? (
          <Loading />
        ) : isError ? (
          <QueryError error={error} onRetry={refetch} />
        ) : (
          <EmptyState
            mascot="sad"
            title="No timetable yet"
            message="Your lectures will show here once your school gives you classes to teach."
          />
        )}
      </View>
    </SafeAreaView>
  );
}

/** Opens a list to choose from; `all` is its first option, for no choice. */
const choose = ({ title, subtitle, all, groups, value, onChange }) =>
  SheetManager.show("choice-sheet", {
    payload: { title, subtitle, value, onChange, groups: [{ options: [{ id: null, ...all }] }, ...groups] },
  });

function ScheduleView({ duties, semester, allRows, rows, scope, onScope, published, refreshing, onRefresh }) {
  const styles = useThemedStyles(makeStyles);
  const palette = useColors();
  const router = useRouter();
  const now = useNow(30000);
  // The timetable only runs during its semester, so the calendar does too.
  // The day stays the same when the school, class or semester changes, as
  // long as it is in there.
  const [wanted, setSelected] = useState(() => new Date());
  const selected = useMemo(() => semester.clamp(wanted), [semester, wanted]);
  const goToday = () => setSelected(new Date());
  const hasLectures = useCallback(
    (d) => semester.contains(d) && dutiesOn(duties, d).length > 0,
    [duties, semester],
  );

  const isToday = compareDay(selected, now) === 0;

  // Lectures and papers get a status (live / up next / done) for today, with
  // the free periods between them.
  const agenda = useMemo(
    () => withFreePeriods(getDaySchedule(dutiesOn(duties, selected), selected, now)),
    [duties, selected, now],
  );

  const lectures = agenda.filter(isLecture);
  const dateKey = toDateKey(selected);
  const running = semesterOn(rows, dateKey);
  const weeks = running && toSemester({ start_date: running.start, end_date: running.end });
  const summary = [
    weeks ? `Week ${weeks.weekOf(selected)} of ${weeks.weeks}` : null,
    dutiesSummary(lectures) || null,
    // Non-breaking spaces keep "12:00 PM" on one line when the summary wraps.
    lectures.length
      ? `${formatClock(lectures[0].start)} – ${formatClock(lectures[lectures.length - 1].end)}`.replace(/ (AM|PM)/g, "\u00a0$1")
      : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const dayTitle = isToday
    ? "Today"
    : compareDay(selected, addDays(now, 1)) === 0
      ? "Tomorrow"
      : selected.toLocaleDateString("en-GB", { weekday: "long" });

  // A lecture opens its details, an exam paper the exam's timetable.
  const open = (item) =>
    item.paper
      ? router.push(timetablePath(item.exam_id, isResit(item), item.school_branch?.id))
      : SheetManager.show("lecture-sheet", {
          payload: { lecture: item, week: courseLectures(duties.week, item), scheme: palette.scheme },
        });

  const weekday = selected.toLocaleDateString("en-GB", { weekday: "long" });
  // What is chosen, in words.
  const schools = schoolChoices(allRows);
  const branch = scope.schoolId ? schools.find((s) => s.id === scope.schoolId)?.branch : null;
  const chosenClass = scope.classId ? allRows.find((row) => row.classId === scope.classId) : null;
  const className = chosenClass ? classLabel({ specialty_name: chosenClass.specialty, level_name: chosenClass.level }) : null;
  const semesterLabel = oneSemester(rows.filter((row) => row.start <= dateKey && dateKey <= row.end)) || oneSemester(rows);

  const chooseSchool = () =>
    choose({
      title: "Choose a school",
      subtitle: "Show your schedule at one school, or at all of them.",
      all: { name: "All schools", hint: "Your whole schedule together" },
      groups: [{ options: schools.map((s) => ({ id: s.id, name: branchLabel(s.branch) || "Your school", hint: s.hint })) }],
      value: scope.schoolId,
      onChange: (id) => onScope({ schoolId: id }),
    });
  const chooseClass = () => {
    const groups = classChoices(allRows, scope);
    choose({
      title: "Choose a class",
      subtitle: "Show only the lessons and exams of one specialty.",
      all: { name: "All classes", hint: branch ? `At ${branchLabel(branch)}` : "At every school" },
      // The school only needs saying when there are several.
      groups: groups.map((g) => ({ title: groups.length > 1 ? branchLabel(g.branch) || "Your school" : undefined, options: g.options })),
      value: scope.classId,
      onChange: (id) => onScope({ classId: id }),
    });
  };
  const chooseSemester = () =>
    choose({
      title: "Choose a semester",
      subtitle: className ? `The semesters of ${className}.` : "Show the schedule of one semester.",
      all: { name: "All semesters", hint: "Running now and coming up" },
      groups: [{ options: semesterChoices(allRows, scope) }],
      value: scope.semesterKey,
      onChange: (id) => onScope({ semesterKey: id }),
    });
  const chosenSemester = scope.semesterKey ? allRows.find((row) => row.semesterKey === scope.semesterKey)?.semester : null;

  // On an empty day: the way to the next one with something on it.
  const nextDay = useMemo(
    () => (agenda.length ? null : nextDutyDay(duties, selected, semester.end)),
    [agenda, duties, selected, semester],
  );

  // Only the lecture list scrolls; a hairline appears under the pinned top
  // once lectures pass beneath it.
  const listRef = useRef(null);
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });
  const dividerStyle = useAnimatedStyle(() => ({ opacity: Math.min(scrollY.value / 12, 1) }));

  // A new day starts at the top of its list.
  const dayKey = selected.toDateString();
  useEffect(() => {
    listRef.current?.scrollTo({ y: 0, animated: false });
  }, [dayKey]);

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <View style={styles.top}>
        <View style={styles.header}>
          <Title />
          <SchoolSwitch branch={branch} onPress={chooseSchool} />
        </View>
        {/* Which timetable this is, once one school is chosen. */}
        {branch ? (
          <Text style={styles.subtitle} numberOfLines={2}>
            {[semesterLabel ? `${semesterLabel} timetable` : null, branchLabel(branch)].filter(Boolean).join(" · ")}
          </Text>
        ) : null}
        <ScheduleFilters
          className={className}
          semester={chosenSemester}
          onPick={(what) => (what === "class" ? chooseClass() : chooseSemester())}
          onClear={(what) => onScope(what === "class" ? { classId: null } : { semesterKey: null })}
        />

        <DateWheel
          selected={selected}
          onSelect={setSelected}
          now={now}
          hasLectures={hasLectures}
          minDate={semester.start}
          maxDate={semester.end}
        />

        <View style={styles.dayHeader}>
          <View style={styles.heading}>
            <Text style={styles.dayTitle} accessibilityRole="header" numberOfLines={1}>
              {dayTitle}
              <Text style={styles.dayDate}>
                {"  "}
                {selected.toLocaleDateString("en-GB", { day: "numeric", month: "long" })}
              </Text>
            </Text>
            {summary ? <Text style={styles.daySummary}>{summary}</Text> : null}
          </View>
          {!isToday && semester.contains(now) ? (
            <Pressable
              onPress={goToday}
              accessibilityRole="button"
              hitSlop={8}
              style={({ pressed }) => [styles.todayButton, pressed && styles.pressed]}
            >
              <Text style={styles.todayText}>Today</Text>
            </Pressable>
          ) : null}
        </View>
        <Animated.View style={[styles.divider, dividerStyle]} />
      </View>

      <Animated.ScrollView
        ref={listRef}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={palette.primary} />}
      >
        {agenda.length ? (
          <View style={styles.agenda} key={dayKey}>
            {agenda.map((item) =>
              item.free ? (
                <FreeRow key={item.id} item={item} now={now} isToday={isToday} />
              ) : (
                <LectureRow key={item.id} item={item} isToday={isToday} showBranch={!branch} onPress={() => open(item)} />
              ),
            )}
          </View>
        ) : !published ? (
          <EmptyState
            mascot="sad"
            title="Timetable not published yet"
            message={`The timetable${className ? ` of ${className}` : ""} hasn't been published yet. Check back soon.`}
          />
        ) : (
          <EmptyState
            mascot="happy"
            title={`No lectures ${isToday ? "today" : `on ${weekday}`}`}
            message={className ? `Nothing for ${className} on this day.` : "Nothing on the timetable. Enjoy the free time!"}
            action={
              nextDay
                ? {
                    label: `Next: ${nextDay.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" })}`,
                    onPress: () => setSelected(nextDay),
                  }
                : undefined
            }
          />
        )}
      </Animated.ScrollView>
    </SafeAreaView>
  );
}
export default ScheduleScreen;

// Colours come from the theme scope.
const makeStyles = (c) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.background },
  top: { paddingHorizontal: 20, paddingTop: 10, gap: 16, backgroundColor: c.background },
  divider: { height: 1, marginHorizontal: -20, backgroundColor: c.border },
  list: { flex: 1 },
  listContent: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 16 },
  heading: { flex: 1, minWidth: 0, gap: 2 },
  title: { flexShrink: 0, fontFamily: "Poppins_700Bold", fontSize: 28, lineHeight: 38, color: c.textPrimary },
  subtitle: { marginTop: -12, fontFamily: "Poppins_500Medium", fontSize: 14, color: c.textSecondary },
  pressed: { backgroundColor: c.pressed },
  dayHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  dayTitle: { fontFamily: "Poppins_700Bold", fontSize: 18, lineHeight: 26, color: c.textPrimary },
  dayDate: { fontFamily: "Poppins_500Medium", fontSize: 14, color: c.textMuted },
  daySummary: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.textSecondary },
  todayButton: {
    flexShrink: 0,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: c.border,
  },
  todayText: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.scheme === "dark" ? c.primaryText : c.primary },
  agenda: { gap: 12 },
});
