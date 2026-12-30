import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import Animated, { FadeIn } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { SchoolLine } from "../../assets/icons/SchoolLine";
import SemesterCard from "../../components/semester/SemesterCard";
import SemesterScreenSkeleton from "../../components/skeleton/SemesterScreenSkeleton";
import { EmptyState, QueryError } from "../../components/ui/QueryState";
import SearchField from "../../components/ui/SearchField";
import SegmentedControl from "../../components/ui/SegmentedControl";
import { MOTION } from "../../constants/motion";
import { useSchoolScope } from "../../hooks/useSchoolScope";
import { useTeacherSemesters } from "../../hooks/api/semester/useTeacherSemesters";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { useStatusBarFor } from "../../theme/useStatusBarFor";
import { inTab, searchSchools, semesterCount, STATUS_TABS, toSchools } from "../../utils/semesterData";
import { branchLabel } from "../../utils/teaching";

/** The teacher's semesters at each of their schools, and their preferred times for each. */
export default function SemesterScreen() {
  return (
    <ThemeScope>
      <SemesterContent />
    </ThemeScope>
  );
}

/** Opens the choice of school. Filled in while one school is in focus. */
function ScopeButton({ focus, onPress }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={`Choose school, now ${focus ? branchLabel(focus.branch) || "one school" : "all schools"}`}
      style={({ pressed }) => [styles.scope, focus && styles.scopeOn, pressed && { opacity: 0.7 }]}
    >
      <SchoolLine width={22} height={22} color={focus ? c.onPrimary : c.accentIcon} />
    </Pressable>
  );
}

function SemesterContent() {
  const router = useRouter();
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  useStatusBarFor(c);
  const user = useSelector((state) => state.auth.user);
  const { data, isLoading, isError, error, refetch, isRefetching } = useTeacherSemesters(user?.id);
  const [tab, setTab] = useState("all");
  const [schoolId, setSchoolId] = useSchoolScope(user?.id);
  const [query, setQuery] = useState("");
  const searching = query.trim().length > 0;

  const schools = useMemo(() => toSchools(data), [data]);
  // The school in focus, or null for all of them (also once it has gone).
  const focus = schools.find((school) => school.id === schoolId) ?? null;
  const visible = useMemo(() => {
    const scoped = focus ? [focus] : schools;
    return inTab(searchSchools(scoped, query), tab);
  }, [schools, focus, query, tab]);

  const chooseSchool = () =>
    SheetManager.show("choice-sheet", {
      payload: {
        title: "Choose a school",
        subtitle: "Show the semesters of one school, or of all.",
        value: focus?.id ?? null,
        onChange: setSchoolId,
        groups: [
          {
            options: [
              { id: null, name: "All schools", hint: semesterCount(schools) },
              ...schools.map((s) => ({ id: s.id, name: branchLabel(s.branch) || "Your school", hint: semesterCount([s]) })),
            ],
          },
        ],
      },
    });
  const openTimes = (semester) => router.push(`/preferred-times/${encodeURIComponent(semester.id)}`);
  const openSemester = (semester) =>
    SheetManager.show("semester-sheet", { payload: { semester, onTimes: () => openTimes(semester) } });

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={
          <RefreshControl
            refreshing={isRefetching && !isLoading}
            onRefresh={refetch}
            tintColor={c.primary}
            colors={[c.primary]}
            progressBackgroundColor={c.card}
          />
        }
      >
        <View style={styles.header}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.title} accessibilityRole="header">
              Semester
            </Text>
            {schools.length ? (
              <Text style={styles.subtitle}>
                {`${focus ? focus.branch?.abbreviation || branchLabel(focus.branch) || "Your school" : "All schools"} · ${semesterCount(focus ? [focus] : schools)}`}
              </Text>
            ) : null}
          </View>
          {schools.length ? <ScopeButton focus={focus} onPress={chooseSchool} /> : null}
        </View>

        {isLoading || !user?.id ? (
          <SemesterScreenSkeleton />
        ) : isError ? (
          <QueryError error={error} onRetry={refetch} />
        ) : schools.length ? (
          <>
            <SearchField
              value={query}
              onChangeText={setQuery}
              placeholder="Search specialty, school or course"
              accessibilityLabel="Search semesters"
            />
            <SegmentedControl segments={STATUS_TABS} value={tab} onChange={setTab} accessibilityLabel="Filter semesters" />

            {visible.map((school) => (
              <Animated.View key={`${tab}-${school.id}`} entering={FadeIn.duration(MOTION)} style={styles.group}>
                <View style={styles.school} accessible accessibilityRole="header">
                  <SchoolLine width={20} height={20} color={c.accentIcon} />
                  <Text style={styles.schoolName}>{branchLabel(school.branch) || "Your school"}</Text>
                </View>
                {school.semesters.map((semester) => (
                  <SemesterCard
                    key={semester.id}
                    semester={semester}
                    onPress={() => openSemester(semester)}
                    onTimes={() => openTimes(semester)}
                  />
                ))}
              </Animated.View>
            ))}

            {!visible.length ? (
              <EmptyState
                title={searching ? "No semesters found" : `No ${tab} semesters`}
                message={
                  searching
                    ? `Nothing here matches “${query.trim()}”. Try a specialty, a course code, or another tab or school.`
                    : "Your other semesters are under All."
                }
              />
            ) : null}
          </>
        ) : (
          <EmptyState title="No semesters yet" message="Your semesters will show here once your school gives you classes to teach." />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.page },
    scroll: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 40, gap: 16 },
    // Same header as the other tabs.
    header: { flexDirection: "row", alignItems: "center", gap: 16 },
    scope: {
      width: 48,
      height: 48,
      borderRadius: 24,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
    },
    scopeOn: { backgroundColor: c.primary, borderColor: c.primary },
    title: { fontFamily: "Poppins_700Bold", fontSize: 28, lineHeight: 38, color: c.textPrimary },
    subtitle: { fontFamily: "Poppins_500Medium", fontSize: 14, color: c.textSecondary },
    group: { gap: 16, marginTop: 8 },
    school: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
    schoolName: { flex: 1, fontFamily: "Poppins_600SemiBold", fontSize: 14, lineHeight: 20, color: c.textPrimary },
  });
