import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import { usePreventRemove } from "expo-router/react-navigation";
import Copy from "lucide-react-native/icons/copy";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { Back } from "../../assets/icons/Back";
import { DayHeadings, default as PeriodGrid } from "../../components/semester/PeriodGrid";
import { PreferredTimesSkeleton } from "../../components/skeleton/SemesterScreenSkeleton";
import Button from "../../components/ui/Button";
import { BranchLine } from "../../components/ui/MetaLine";
import { EmptyState, QueryError } from "../../components/ui/QueryState";
import { usePreferredTimes, useSavePreferredTimes } from "../../hooks/api/semester/usePreferredTimes";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { useStatusBarFor } from "../../theme/useStatusBarFor";
import {
  busyCells,
  cellKey,
  cellsFrom,
  halfDayCells,
  hoursLabel,
  minutesOf,
  sameCells,
  timesFrom,
  toggleCells,
  WEEKDAYS,
  withoutTime,
} from "../../utils/preferredTimes";
import { getApiErrorMessage } from "../../utils/safe";
import { closedReason, toSemester } from "../../utils/semesterData";

/**
 * Choosing when the teacher prefers to teach one class's semester: their
 * school's teaching periods as a week to tick, or the times of another
 * semester to start from. Nothing is kept until it is saved.
 */
export default function PreferredTimesPage() {
  return (
    <ThemeScope>
      <PreferredTimes />
    </ThemeScope>
  );
}

function PreferredTimes() {
  const { schoolSemesterId } = useLocalSearchParams();
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  useStatusBarFor(c);
  const user = useSelector((state) => state.auth.user);
  const { data, isLoading, isError, error, refetch } = usePreferredTimes(user?.id, schoolSemesterId);
  const semester = useMemo(() => (data?.semester ? toSemester(data.semester) : null), [data]);
  const closed = closedReason(semester);

  if (semester && !closed && data.periods?.length) {
    return <Editor key={semester.id} semester={semester} data={data} teacherId={user?.id} />;
  }
  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <View style={styles.intro}>
        <Header semester={semester} />
        {isError ? (
          <QueryError error={error} onRetry={refetch} />
        ) : isLoading || !user?.id ? (
          <PreferredTimesSkeleton />
        ) : (
          <EmptyState title="Preferred times are closed" message={closed ?? "This school has not set its teaching periods yet."} />
        )}
      </View>
    </SafeAreaView>
  );
}

function Header({ semester }) {
  const router = useRouter();
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/Semester"));
  return (
    <View style={{ gap: 4 }}>
      <Pressable onPress={goBack} hitSlop={12} accessibilityRole="button" accessibilityLabel="Go back" style={styles.back}>
        <Back width={24} height={24} color={c.textPrimary} />
      </Pressable>
      <Text style={styles.title} accessibilityRole="header">
        Preferred times
      </Text>
      {semester ? (
        <>
          <Text style={styles.meta}>{`${semester.title} · ${semester.name}`}</Text>
          <BranchLine branch={semester.branch} />
        </>
      ) : null}
    </View>
  );
}

function Chip({ label, icon: Icon, selected = false, onPress }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const color = selected || Icon ? c.primaryText : c.textPrimary;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [styles.chip, selected && styles.chipOn, pressed && { backgroundColor: c.pressed }]}
    >
      {Icon ? <Icon size={16} color={color} /> : null}
      <Text style={[styles.chipText, { color }]}>{label}</Text>
    </Pressable>
  );
}

const tap = () => {
  if (Platform.OS !== "web") Haptics.selectionAsync().catch(() => {});
};

function Editor({ semester, data, teacherId }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useThemedStyles(makeStyles);
  const { days, periods, copy_from: sources = [] } = data;
  const busy = useMemo(() => busyCells(data.busy, periods), [data.busy, periods]);
  // As opened; the Set then changes only by the teacher's hand.
  const [saved] = useState(() => cellsFrom(semester.preferred.times, periods, busy));
  const [cells, setCells] = useState(saved);
  // Saved, or given up: the page closes itself.
  const [done, setDone] = useState(false);
  const save = useSavePreferredTimes(teacherId);

  const times = useMemo(() => timesFrom(cells, periods), [cells, periods]);
  const changed = !sameCells(cells, saved);
  const dayCount = new Set(times.map((t) => t.day)).size;

  const toggle = useCallback(
    (keys) => {
      tap();
      setCells((now) => toggleCells(now, keys, busy));
    },
    [busy],
  );
  const toggleCell = useCallback((day, index) => toggle([cellKey(day, index)]), [toggle]);
  const toggleDay = (day) => toggle(periods.map((_, i) => cellKey(day, i)));
  const togglePeriod = (index) => toggle(WEEKDAYS.filter((d) => days.includes(d)).map((day) => cellKey(day, index)));

  const halves = [
    { label: "Mornings", keys: halfDayCells("morning", days, periods) },
    { label: "Afternoons", keys: halfDayCells("afternoon", days, periods) },
  ].map((half) => ({ ...half, keys: half.keys.filter((k) => !busy.has(k)) }));

  // Leaving with changes asks first, however the teacher leaves.
  usePreventRemove(changed && !done, () =>
    SheetManager.show("discard-times-sheet", { payload: { onDiscard: () => setDone(true) } }),
  );
  useEffect(() => {
    if (!done) return;
    if (router.canGoBack()) router.back();
    else router.replace("/Semester");
  }, [done, router]);

  const submit = () =>
    save.mutate(
      { schoolSemesterId: semester.id, times },
      {
        onSuccess: () => {
          if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          setDone(true);
        },
      },
    );
  const preview = () =>
    SheetManager.show("preview-times-sheet", {
      payload: { times, onRemove: (time) => setCells((now) => withoutTime(now, time, periods)) },
    });
  const copy = () =>
    SheetManager.show("copy-times-sheet", { payload: { sources, periods, busy, replaces: cells.size > 0, onUse: setCells } });

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView stickyHeaderIndices={[1]} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
        <View style={styles.intro}>
          <Header semester={semester} />
          <Text style={styles.help}>
            Tap the periods you can teach. Tap a day or a time to pick all of it.
            {busy.size ? " Grey periods already have one of your lessons." : ""}
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroller} contentContainerStyle={styles.chips}>
            {sources.length ? <Chip label="Copy times" icon={Copy} onPress={copy} /> : null}
            {halves.map((half) =>
              half.keys.length ? (
                <Chip key={half.label} label={half.label} selected={half.keys.every((k) => cells.has(k))} onPress={() => toggle(half.keys)} />
              ) : null,
            )}
            {cells.size ? <Chip label="Clear" onPress={() => setCells(new Set())} /> : null}
          </ScrollView>
        </View>
        <View style={styles.gridSide}>
          <DayHeadings days={days} onToggleDay={toggleDay} />
        </View>
        <View style={styles.gridSide}>
          <PeriodGrid days={days} periods={periods} cells={cells} busy={busy} onToggle={toggleCell} onTogglePeriod={togglePeriod} />
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 14) }]}>
        {save.isError ? (
          <Text style={styles.error} accessibilityRole="alert">
            {getApiErrorMessage(save.error, "Your times could not be saved. Please try again.")}
          </Text>
        ) : null}
        <View style={styles.footerRow}>
          <Pressable
            onPress={preview}
            disabled={!times.length}
            accessibilityRole="button"
            accessibilityLabel="Preview your week"
            style={({ pressed }) => [styles.summary, pressed && { opacity: 0.7 }]}
          >
            <Text style={styles.summaryTitle} accessibilityLiveRegion="polite">
              {times.length ? `${hoursLabel(minutesOf(times))} a week` : "No times"}
            </Text>
            <Text style={[styles.summaryText, times.length > 0 && styles.link]}>
              {times.length ? `${dayCount} ${dayCount === 1 ? "day" : "days"} · Preview` : "Any time suits you"}
            </Text>
          </Pressable>
          <Button
            style={styles.save}
            label={changed && !times.length ? "Remove times" : "Save"}
            disabled={!changed}
            busy={save.isPending || done}
            onPress={submit}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.page },
    intro: { paddingHorizontal: 20, paddingTop: 10, gap: 14 },
    back: { width: 32, height: 32, justifyContent: "center", marginBottom: 4 },
    title: { fontFamily: "Poppins_700Bold", fontSize: 26, lineHeight: 36, color: c.textPrimary },
    meta: { fontFamily: "Poppins_500Medium", fontSize: 14, lineHeight: 21, color: c.textPrimary },
    help: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 20, color: c.textSecondary },
    chipsScroller: { marginHorizontal: -20, flexGrow: 0 },
    chips: { gap: 8, paddingHorizontal: 20 },
    chip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      height: 40,
      paddingHorizontal: 14,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
    },
    chipOn: { borderColor: c.primary, backgroundColor: c.primarySoft },
    chipText: { fontFamily: "Poppins_500Medium", fontSize: 13 },
    gridSide: { paddingHorizontal: 14, backgroundColor: c.page },
    footer: {
      gap: 8,
      paddingTop: 12,
      paddingHorizontal: 20,
      backgroundColor: c.card,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: c.border,
    },
    footerRow: { flexDirection: "row", alignItems: "center", gap: 16 },
    summary: { flex: 1, minHeight: 44, justifyContent: "center" },
    summaryTitle: { fontFamily: "Poppins_700Bold", fontSize: 16, lineHeight: 23, color: c.textPrimary },
    summaryText: { fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 19, color: c.textSecondary },
    link: { color: c.primaryText },
    save: { minWidth: 140 },
    error: { fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 19, color: c.dangerStrong },
  });
