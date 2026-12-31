import { useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import ExamOverviewCard from "../../components/exam/ExamOverviewCard";
import SectionHeader from "../../components/home/SectionHeader";
import { ExamScreenSkeleton } from "../../components/skeleton/ExamScreenSkeleton";
import FilterButton from "../../components/ui/FilterButton";
import { EmptyState, QueryError } from "../../components/ui/QueryState";
import SearchField from "../../components/ui/SearchField";
import { useTeacherExams } from "../../hooks/api/exam/useTeacherExams";
import { useNow } from "../../hooks/useNow";
import { useRefreshOnFocus } from "../../hooks/useRefreshOnFocus";
import { useSchoolScope } from "../../hooks/useSchoolScope";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { useStatusBarFor } from "../../theme/useStatusBarFor";
import { searchExamGroups, toExamGroups } from "../../utils/examData";
import { examRows, examSections, examsIn, marksSummary } from "../../utils/examMarks";
import { dayKey } from "../../utils/examTimetable";
import { filterCount, settle } from "../../utils/scheduleScope";
import { branchLabel, classLabel } from "../../utils/teaching";

function ExamScreen() {
  return (
    <ThemeScope>
      <ExamContent />
    </ThemeScope>
  );
}

/** The exams of the teacher's courses, by what is left to do: marks to enter come first. */
function ExamContent() {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  useStatusBarFor(c);
  const user = useSelector((state) => state.auth.user);
  const { data, isLoading, isError, error, refetch } = useTeacherExams(user?.id);
  // What the school allows can change at any time (marks opened, a timetable out).
  useRefreshOnFocus(refetch);
  // The spinner is for a pull; other refreshes are quiet.
  const [pulled, setPulled] = useState(false);
  const pull = async () => {
    setPulled(true);
    await refetch();
    setPulled(false);
  };
  const groups = useMemo(() => toExamGroups(data?.data), [data]);
  const rows = useMemo(() => examRows(groups), [groups]);
  const [schoolId, setSchoolId] = useSchoolScope(user?.id);
  const [filters, setFilters] = useState({ classId: null, semesterKey: null });
  const [query, setQuery] = useState("");
  const today = dayKey(useNow(60000));
  const searching = query.trim().length > 0;
  // What the teacher has no exam in (any more) is left out of the scope.
  const scope = settle(rows, { ...filters, schoolId });
  const inScope = examsIn(groups, scope);
  const sections = examSections(searchExamGroups(inScope, query), today);
  const found = sections.reduce((sum, section) => sum + section.exams.length, 0);

  // What the page is narrowed to, then what is there.
  const branch = scope.schoolId ? rows.find((row) => row.schoolId === scope.schoolId)?.branch : null;
  const chosen = scope.classId ? rows.find((row) => row.classId === scope.classId) : null;
  const context = [
    chosen ? classLabel({ specialty_name: chosen.specialty, level_name: chosen.level }) : null,
    scope.semesterKey ? rows.find((row) => row.semesterKey === scope.semesterKey)?.semester : null,
    branch ? branch.abbreviation || branchLabel(branch) : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const openFilters = () =>
    SheetManager.show("filter-sheet", {
      payload: {
        title: "Filter exams",
        action: "Show exams",
        rows,
        scope,
        onApply: (next) => {
          setSchoolId(next.schoolId);
          setFilters({ classId: next.classId, semesterKey: next.semesterKey });
        },
      },
    });

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={
          <RefreshControl
            refreshing={pulled}
            onRefresh={pull}
            tintColor={c.primary}
            colors={[c.primary]}
            progressBackgroundColor={c.card}
          />
        }
      >
        <View style={styles.header}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.title} accessibilityRole="header">
              Exams
            </Text>
            {context ? <Text style={styles.context}>{context}</Text> : null}
            {groups.length ? <Text style={styles.subtitle}>{marksSummary(inScope)}</Text> : null}
          </View>
          {groups.length ? <FilterButton count={filterCount(scope)} onPress={openFilters} /> : null}
        </View>

        {isLoading || !user?.id ? (
          <ExamScreenSkeleton />
        ) : isError ? (
          <QueryError error={error} onRetry={refetch} />
        ) : groups.length ? (
          <>
            <SearchField
              value={query}
              onChangeText={setQuery}
              placeholder="Search by exam, course or class"
              accessibilityLabel="Search exams"
            />

            {searching && found ? (
              <Text style={styles.resultCount} accessibilityLiveRegion="polite">
                {`${found} ${found === 1 ? "exam matches" : "exams match"} “${query.trim()}”`}
              </Text>
            ) : null}

            {searching && !found ? (
              <EmptyState
                title="No exams found"
                message={`Nothing matches “${query.trim()}”${context ? ` in ${context}` : ""}. Try a course code, a class or CA${filterCount(scope) ? ", or use fewer filters" : ""}.`}
              />
            ) : null}

            {sections.map((section) => (
              <View key={section.id} style={styles.group}>
                <SectionHeader title={section.title} caption={`${section.exams.length} ${section.exams.length === 1 ? "exam" : "exams"}`} />
                {section.exams.map((exam) => (
                  <ExamOverviewCard key={exam.exam_id} exam={exam} showBranch={!branch} />
                ))}
              </View>
            ))}
          </>
        ) : (
          <EmptyState title="No exams yet" message="The exams of your courses will appear here once your school creates them." />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
export default ExamScreen;

const makeStyles = (c) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.page },
    scroll: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 32, gap: 16 },
    header: { flexDirection: "row", alignItems: "center", gap: 16 },
    title: { fontFamily: "Poppins_700Bold", fontSize: 28, lineHeight: 38, color: c.textPrimary },
    context: { fontFamily: "Poppins_600SemiBold", fontSize: 14, lineHeight: 21, color: c.primaryText },
    subtitle: { fontFamily: "Poppins_500Medium", fontSize: 14, color: c.textSecondary },
    group: { gap: 16, marginTop: 4 },
    resultCount: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.textSecondary, marginBottom: -4 },
  });
