import { useLocalSearchParams, useRouter } from "expo-router";
import { usePreventRemove } from "expo-router/react-navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FlatList, Keyboard, KeyboardAvoidingView, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { Back } from "../../assets/icons/Back";
import { SearchLine } from "../../assets/icons/SearchLine";
import MarkRow from "../../components/exam/MarkRow";
import { MarkSheetSkeleton } from "../../components/skeleton/ExamScreenSkeleton";
import Button from "../../components/ui/Button";
import { EmptyState, QueryError } from "../../components/ui/QueryState";
import SearchField from "../../components/ui/SearchField";
import { useMarkEntry, useMarks } from "../../hooks/api/exam/useMarks";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { useStatusBarFor } from "../../theme/useStatusBarFor";
import { examDisplayName } from "../../utils/examData";
import { closedNote, searchCandidates, sheetSummary } from "../../utils/examMarks";
import { classLabel } from "../../utils/teaching";

/** The marks of one of the teacher's courses in one exam: every student, graded as they type. */
export default function MarksPage() {
  return (
    <ThemeScope>
      <Marks />
    </ThemeScope>
  );
}

const useGoBack = () => {
  const router = useRouter();
  return useCallback(() => (router.canGoBack() ? router.back() : router.replace("/Exam")), [router]);
};

function Marks() {
  const { examId, course } = useLocalSearchParams();
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  useStatusBarFor(c);
  const goBack = useGoBack();
  const user = useSelector((state) => state.auth.user);
  const query = useMarks(user?.id, examId, course);
  const sheet = query.data?.data;

  if (sheet) return <Sheet key={`${examId}|${course}`} teacherId={user.id} examId={examId} courseId={course} sheet={sheet} query={query} />;
  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <View style={styles.top}>
        <TopBar onBack={goBack} />
        <Text style={styles.title} accessibilityRole="header">
          Marks
        </Text>
        {query.isError ? <QueryError error={query.error} onRetry={query.refetch} /> : <MarkSheetSkeleton />}
      </View>
    </SafeAreaView>
  );
}

function TopBar({ onBack, children }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.topBar}>
      <Pressable onPress={onBack} hitSlop={12} accessibilityRole="button" accessibilityLabel="Go back" style={styles.back}>
        <Back width={24} height={24} color={c.textPrimary} />
      </Pressable>
      {children}
    </View>
  );
}

function Sheet({ teacherId, examId, courseId, sheet, query }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const goBack = useGoBack();
  const { typed, refused, status, problem, type, flush, unsaved } = useMarkEntry(teacherId, examId, courseId, sheet);
  const locked = !sheet.entry.can_enter;
  const summary = sheetSummary(sheet, typed);
  const wrong = summary.wrong + Object.keys(refused).length;

  // ---- Which students are listed
  const [search, setSearch] = useState("");
  const searching = search.trim().length > 0;
  const searchBox = useRef(null);
  // The students without a mark when this was turned on: nobody leaves the
  // list the moment their mark is typed.
  const [unmarked, setUnmarked] = useState(null);
  const shown = useMemo(
    // A search looks at everyone, marked or not.
    () => (searching ? searchCandidates(sheet.candidates, search) : sheet.candidates.filter((s) => !unmarked || unmarked.has(s.candidate_id))),
    [search, searching, sheet.candidates, unmarked],
  );
  const left = sheet.candidates.filter((s) => s.mark === null && !typed[s.candidate_id]);

  // ---- Moving from box to box
  const list = useRef(null);
  const inputs = useRef(new Map());
  const [focused, setFocused] = useState(null);
  const register = useCallback((id, input) => {
    if (input) inputs.current.set(id, input);
    else inputs.current.delete(id);
  }, []);
  const canMark = useCallback((student) => sheet.ca_max === null || student.ca_mark !== null, [sheet.ca_max]);
  const next = useCallback(
    (id, stay = false) => {
      const at = shown.findIndex((student) => student.candidate_id === id);
      const index = stay ? at : shown.findIndex((student, i) => i > at && canMark(student));
      if (index < 0) return Keyboard.dismiss();
      const target = shown[index].candidate_id;
      list.current?.scrollToIndex({ index, viewPosition: 0.3, animated: true });
      // A row further down is only there once the list has scrolled to it.
      const focus = (tries) => {
        const input = inputs.current.get(target);
        if (input) input.focus();
        else if (tries) setTimeout(() => focus(tries - 1), 60);
      };
      focus(8);
    },
    [canMark, shown],
  );
  const leave = useCallback(
    (id) => {
      setFocused((now) => (now === id ? null : now));
      flush();
    },
    [flush],
  );

  // From anywhere in the list: back to the search box, ready to type.
  const openSearch = () => {
    list.current?.scrollToOffset({ offset: 0, animated: false });
    searchBox.current?.focus();
  };
  // The keyboard's search key goes to the mark of the first student found.
  const markFirst = () => {
    const first = searching && !locked ? shown.find(canMark) : null;
    if (first) next(first.candidate_id, true);
  };

  // ---- Leaving: what is typed is saved first; asks only when it can't be
  const [done, setDone] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const close = async () => {
    if (leaving) return;
    Keyboard.dismiss();
    setLeaving(true);
    const saved = await flush();
    setLeaving(false);
    if (saved && !wrong) return setDone(true);
    SheetManager.show("discard-times-sheet", {
      payload: {
        message: saved
          ? `${wrong} ${wrong === 1 ? "mark is" : "marks are"} not valid and will not be kept.`
          : "Some marks could not be saved yet. They will be lost.",
        onDiscard: () => setDone(true),
      },
    });
  };
  usePreventRemove((unsaved > 0 || wrong > 0 || status === "saving") && !done, close);
  useEffect(() => {
    if (done) goBack();
  }, [done, goBack]);

  const header = (
    <View style={styles.intro}>
      <View style={{ gap: 2 }}>
        <Text style={styles.title} accessibilityRole="header">
          {sheet.course.course_title || sheet.course.course_code}
        </Text>
        <Text style={styles.exam}>{[sheet.course.course_code, examDisplayName(sheet.exam_name)].filter(Boolean).join(" · ")}</Text>
        <Text style={styles.meta}>{classLabel(sheet.class)}</Text>
      </View>
      {locked ? (
        <View style={styles.notice}>
          <Text style={styles.noticeText}>{`${closedNote({ mark_entry: sheet.entry })}. Marks can't be changed here.`}</Text>
        </View>
      ) : null}
      {sheet.candidates.length ? (
        <>
          <SearchField
            ref={searchBox}
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={markFirst}
            submitBehavior="submit"
            placeholder="Search by name or matricule"
            accessibilityLabel="Search students"
          />
          {searching && shown.length ? (
            <Text style={styles.meta} accessibilityLiveRegion="polite">
              {`${shown.length} ${shown.length === 1 ? "student" : "students"} found`}
            </Text>
          ) : null}
          {!locked && !searching && (unmarked || (left.length > 0 && left.length < sheet.candidates.length)) ? (
            <Pressable
              onPress={() => setUnmarked(unmarked ? null : new Set(left.map((s) => s.candidate_id)))}
              accessibilityRole="switch"
              accessibilityState={{ checked: !!unmarked }}
              style={({ pressed }) => [styles.chip, unmarked && styles.chipOn, pressed && { opacity: 0.7 }]}
            >
              <Text style={[styles.chipText, unmarked && { color: c.primaryText }]}>
                {unmarked ? "Showing students without a mark" : `Show the ${left.length} without a mark`}
              </Text>
            </Pressable>
          ) : null}
        </>
      ) : null}
    </View>
  );

  const progress = summary.total ? summary.marked / summary.total : 0;
  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <View style={styles.bar}>
          <TopBar onBack={unsaved || wrong || status === "saving" ? close : goBack}>
            <View style={styles.tools}>
              {locked ? null : <SaveState status={status} onRetry={flush} />}
              {sheet.candidates.length ? (
                <Pressable
                  onPress={openSearch}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel="Search for a student"
                  style={({ pressed }) => [styles.searchButton, pressed && { backgroundColor: c.pressed }]}
                >
                  <SearchLine width={22} height={22} color={c.primaryText} />
                </Pressable>
              ) : null}
            </View>
          </TopBar>
        </View>
        <FlatList
          ref={list}
          data={shown}
          keyExtractor={(student) => student.candidate_id}
          renderItem={({ item }) => (
            <MarkRow
              sheet={sheet}
              candidate={item}
              typed={typed[item.candidate_id]}
              refused={refused[item.candidate_id]}
              locked={locked}
              focused={focused === item.candidate_id}
              register={register}
              onType={type}
              onFocus={setFocused}
              onLeave={leave}
              onNext={next}
            />
          )}
          ListHeaderComponent={header}
          ListEmptyComponent={
            sheet.candidates.length ? (
              <EmptyState title="No students found" message={searching ? `Nobody matches “${search.trim()}”. Try part of a name or the matricule.` : "Every student here has a mark."} />
            ) : (
              <EmptyState title="No students yet" message="The students who write this exam will appear here once your school registers them." />
            )
          }
          contentContainerStyle={styles.list}
          initialNumToRender={8}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          onScrollToIndexFailed={({ index, averageItemLength }) => {
            list.current?.scrollToOffset({ offset: index * averageItemLength, animated: false });
          }}
          refreshControl={
            <RefreshControl refreshing={false} onRefresh={query.refetch} tintColor={c.primary} colors={[c.primary]} />
          }
        />
        {sheet.candidates.length ? (
          <View style={[styles.footer, { paddingBottom: focused ? 12 : Math.max(insets.bottom, 14) }]}>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${progress * 100}%` }, progress === 1 && { backgroundColor: c.success }]} />
            </View>
            {status === "failed" ? (
              <Text style={styles.problem} accessibilityRole="alert">
                {problem}
              </Text>
            ) : null}
            <View style={styles.footerRow}>
              <View style={{ flex: 1, minWidth: 0 }} accessible accessibilityLiveRegion="polite">
                <Text style={styles.count}>{`${summary.marked} of ${summary.total} marked`}</Text>
                <Text style={styles.meta} numberOfLines={1}>
                  {wrong
                    ? `${wrong} ${wrong === 1 ? "mark needs" : "marks need"} fixing`
                    : summary.marked
                      ? `${summary.passed} passed · ${summary.failed} failed`
                      : "Marks are saved as you type"}
                </Text>
              </View>
              {locked ? null : focused ? (
                <Button small label="Next" onPress={() => next(focused)} style={styles.action} />
              ) : (
                <Button small label="Done" busy={leaving} onPress={close} style={styles.action} />
              )}
            </View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** "Saving…", "Saved" or a way to try again, at the top of the page. */
function SaveState({ status, onRetry }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  if (status === "failed") {
    return (
      <Pressable onPress={onRetry} hitSlop={10} accessibilityRole="button" style={[styles.state, { backgroundColor: c.dangerSoft }]}>
        <Text style={[styles.stateText, { color: c.dangerStrong }]}>Not saved · Try again</Text>
      </Pressable>
    );
  }
  if (status === "idle") return null;
  const saved = status === "saved";
  return (
    <View style={[styles.state, { backgroundColor: saved ? c.successSoft : c.chip }]} accessibilityLiveRegion="polite">
      <Text style={[styles.stateText, { color: saved ? c.successText : c.textSecondary }]}>{saved ? "Saved" : "Saving…"}</Text>
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.page },
    top: { paddingHorizontal: 20, paddingTop: 10, gap: 14 },
    bar: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 6 },
    topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 44 },
    tools: { flexDirection: "row", alignItems: "center", gap: 10 },
    searchButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
    },
    back: { width: 36, height: 36, marginLeft: -6, alignItems: "center", justifyContent: "center" },
    state: { height: 30, paddingHorizontal: 12, borderRadius: 15, justifyContent: "center" },
    stateText: { fontFamily: "Poppins_600SemiBold", fontSize: 12, lineHeight: 18 },
    intro: { gap: 16, paddingBottom: 4 },
    title: { fontFamily: "Poppins_700Bold", fontSize: 24, lineHeight: 33, color: c.textPrimary },
    exam: { fontFamily: "Poppins_500Medium", fontSize: 14, lineHeight: 21, color: c.textPrimary },
    meta: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 20, color: c.textSecondary },
    notice: { padding: 14, borderRadius: 14, backgroundColor: c.chip },
    noticeText: { fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 20, color: c.textPrimary },
    chip: { alignSelf: "flex-start", minHeight: 40, justifyContent: "center", paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
    chipOn: { borderColor: c.primary, backgroundColor: c.primarySoft },
    chipText: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.textPrimary },
    list: { paddingHorizontal: 20, paddingBottom: 32, gap: 16 },
    footer: { gap: 10, paddingHorizontal: 20, backgroundColor: c.card },
    track: { height: 3, marginHorizontal: -20, backgroundColor: c.primaryTrack },
    fill: { height: 3, backgroundColor: c.primary },
    footerRow: { flexDirection: "row", alignItems: "center", gap: 16 },
    count: { fontFamily: "Poppins_700Bold", fontSize: 16, lineHeight: 23, color: c.textPrimary },
    problem: { fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 19, color: c.dangerStrong },
    action: { minWidth: 120 },
  });
