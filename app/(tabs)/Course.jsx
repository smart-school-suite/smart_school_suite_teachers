import { useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import CourseCard from "../../components/course/CourseCard";
import SectionHeader from "../../components/home/SectionHeader";
import CourseScreenSkeleton from "../../components/skeleton/CourseScreenSkeleton";
import FilterButton from "../../components/ui/FilterButton";
import { EmptyState, QueryError } from "../../components/ui/QueryState";
import SearchField from "../../components/ui/SearchField";
import { useSchoolScope } from "../../hooks/useSchoolScope";
import { useTeacherCourses } from "../../hooks/api/course/useTeacherCourses";
import { searchCourseGroups, toCourseGroups } from "../../utils/courseData";
import { courseRows, coursesIn, coursesSummary } from "../../utils/courseFilter";
import { filterCount, settle } from "../../utils/scheduleScope";
import { branchLabel, classLabel } from "../../utils/teaching";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { useStatusBarFor } from "../../theme/useStatusBarFor";

/** Courses follow the teacher's dark mode choice. */
function CourseScreen() {
  return (
    <ThemeScope>
      <CourseContent />
    </ThemeScope>
  );
}

function CourseContent() {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  useStatusBarFor(c);
  const user = useSelector((state) => state.auth.user);
  const { data, isLoading, isError, error, refetch, isRefetching } = useTeacherCourses(user?.id);
  const groups = useMemo(() => toCourseGroups(data?.data), [data]);
  const rows = useMemo(() => courseRows(groups), [groups]);
  const [schoolId, setSchoolId] = useSchoolScope(user?.id);
  const [filters, setFilters] = useState({ classId: null, semesterKey: null });
  const [query, setQuery] = useState("");
  const searching = query.trim().length > 0;
  // What the teacher has no course in (any more) is left out of the scope.
  const scope = settle(rows, { ...filters, schoolId });
  const inScope = coursesIn(groups, scope);
  const visible = searchCourseGroups(inScope, query);
  const found = visible.reduce((sum, g) => sum + g.courses.length, 0);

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
        title: "Filter courses",
        action: "Show courses",
        rows,
        scope,
        onApply: (next) => {
          setSchoolId(next.schoolId);
          setFilters({ classId: next.classId, semesterKey: next.semesterKey });
        },
      },
    });
  const open = (course) => SheetManager.show("course-sheet", { payload: course });

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={<RefreshControl
            refreshing={isRefetching && !isLoading}
            onRefresh={refetch}
            tintColor={c.primary}
            colors={[c.primary]}
            progressBackgroundColor={c.card}
          />}
      >
        <View style={styles.header}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.title} accessibilityRole="header">
              Courses
            </Text>
            {context ? <Text style={styles.context}>{context}</Text> : null}
            {groups.length ? <Text style={styles.subtitle}>{coursesSummary(inScope, scope.classId)}</Text> : null}
          </View>
          {groups.length ? <FilterButton count={filterCount(scope)} onPress={openFilters} /> : null}
        </View>

        {isLoading || !user?.id ? (
          <CourseScreenSkeleton />
        ) : isError ? (
          <QueryError error={error} onRetry={refetch} />
        ) : groups.length ? (
          <>
            <SearchField
              value={query}
              onChangeText={setQuery}
              placeholder="Search by course, code or class"
              accessibilityLabel="Search courses"
            />

            {searching && found ? (
              <Text style={styles.resultCount} accessibilityLiveRegion="polite">
                {`${found} ${found === 1 ? "course matches" : "courses match"} “${query.trim()}”`}
              </Text>
            ) : null}

            {searching && !found ? (
              <EmptyState
                title="No courses found"
                message={`Nothing matches “${query.trim()}”${context ? ` in ${context}` : ""}. Try a course code or a class${filterCount(scope) ? ", or use fewer filters" : ""}.`}
              />
            ) : null}

            {visible.map((group) => (
              <View key={group.semesterId} style={styles.group}>
                <SectionHeader
                  title={group.semester}
                  caption={`${group.courses.length} ${group.courses.length === 1 ? "course" : "courses"} · ${group.credits} credits`}
                />
                {group.courses.map((course) => (
                  <CourseCard key={course.id} course={course} showBranch={!branch} onPress={() => open(course)} />
                ))}
              </View>
            ))}
          </>
        ) : (
          <EmptyState
            title="No courses yet"
            message="Your courses will appear here once your school gives you some to teach."
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
export default CourseScreen;

const makeStyles = (c) =>
  StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.page },
  scroll: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 32, gap: 16 },
  header: { flexDirection: "row", alignItems: "center", gap: 16 },
  title: { fontFamily: "Poppins_700Bold", fontSize: 28, lineHeight: 38, color: c.textPrimary },
  context: { fontFamily: "Poppins_600SemiBold", fontSize: 14, lineHeight: 21, color: c.primaryText },
  subtitle: { fontFamily: "Poppins_500Medium", fontSize: 14, color: c.textSecondary },
  group: { gap: 12, marginTop: 4 },
  resultCount: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.textSecondary, marginBottom: -4 },
  });
