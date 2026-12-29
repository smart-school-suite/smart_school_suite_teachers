import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import Animated, { FadeIn } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { SchoolLine } from "../../assets/icons/SchoolLine";
import SemesterCard from "../../components/semester/SemesterCard";
import SemesterScreenSkeleton from "../../components/skeleton/SemesterScreenSkeleton";
import FilterTab from "../../components/ui/FilterTab";
import { EmptyState, QueryError } from "../../components/ui/QueryState";
import SearchField from "../../components/ui/SearchField";
import { MOTION } from "../../constants/motion";
import { useTeacherSemesters } from "../../hooks/api/semester/useTeacherSemesters";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { useStatusBarFor } from "../../theme/useStatusBarFor";
import { countSemesters, inTab, searchSchools, teachingSummary, toSchools, toStatusTabs } from "../../utils/semesterData";
import { branchLabel } from "../../utils/teaching";

/** The teacher's semesters at each of their schools, and their preferred times for each. */
export default function SemesterScreen() {
  return (
    <ThemeScope>
      <SemesterContent />
    </ThemeScope>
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
  const [query, setQuery] = useState("");
  const searching = query.trim().length > 0;

  const schools = useMemo(() => toSchools(data), [data]);
  const matches = useMemo(() => searchSchools(schools, query), [schools, query]);
  // The tabs stay put while searching; their counts say how many match.
  const tabs = useMemo(
    () => toStatusTabs(schools).map((t) => ({ ...t, count: countSemesters(inTab(matches, t.id)) })),
    [schools, matches],
  );
  const activeTab = tabs.some((t) => t.id === tab) ? tab : "all";
  const visible = inTab(matches, activeTab);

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
          <Text style={styles.title} accessibilityRole="header">
            Semester
          </Text>
          {schools.length ? <Text style={styles.subtitle}>{teachingSummary(schools)}</Text> : null}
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
            {tabs.length > 2 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.tabs}
                style={styles.tabsScroller}
                accessibilityRole="tablist"
              >
                {tabs.map((t) => (
                  <FilterTab key={t.id} label={t.label} count={t.count} selected={activeTab === t.id} onPress={() => setTab(t.id)} />
                ))}
              </ScrollView>
            ) : null}

            {visible.map((school) => (
              <Animated.View key={`${activeTab}-${school.id}`} entering={FadeIn.duration(MOTION)} style={styles.group}>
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
                title="No semesters found"
                message={searching ? `Nothing matches “${query.trim()}”. Try a specialty, a school or a course code.` : "Nothing to show here."}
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
    scroll: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 32, gap: 16 },
    // Same header as the other tabs.
    header: { gap: 2 },
    title: { fontFamily: "Poppins_700Bold", fontSize: 28, lineHeight: 38, color: c.textPrimary },
    subtitle: { fontFamily: "Poppins_500Medium", fontSize: 14, color: c.textSecondary },
    tabsScroller: { marginHorizontal: -20, flexGrow: 0 },
    tabs: { columnGap: 8, paddingHorizontal: 20 },
    group: { gap: 12, marginTop: 4 },
    school: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
    schoolName: { flex: 1, fontFamily: "Poppins_600SemiBold", fontSize: 14, lineHeight: 20, color: c.textPrimary },
  });
