import { useCallback, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import HomeHeader from "../../components/home/HomeHeader";
import { useAuth } from "../../context/authContext";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { useStatusBarFor } from "../../theme/useStatusBarFor";
import { getSchoolNames, getTeachingLine } from "../../utils/teacher";

/** Home follows the teacher's dark mode choice. */
export default function HomeScreen() {
  return (
    <ThemeScope>
      <HomeContent />
    </ThemeScope>
  );
}

/**
 * Where a teacher lands after signing in: who they are and where they teach
 * (from /me). Timetable, courses and the rest are added here as they are built.
 */
function HomeContent() {
  const palette = useColors();
  const styles = useThemedStyles(makeStyles);
  useStatusBarFor(palette);
  const user = useSelector((state) => state.auth.user);
  const { getAuthenticatedUser } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  // Pull down to reload the teacher's details.
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await getAuthenticatedUser();
    } finally {
      setRefreshing(false);
    }
  }, [getAuthenticatedUser]);

  const { school, branch } = getSchoolNames(user);
  const rows = [
    { label: "School", value: school },
    { label: "Branch", value: branch },
    { label: "Specialties", value: getTeachingLine(user) },
    { label: "Email", value: user?.email },
  ].filter((row) => row.value);

  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right"]}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={palette.primary}
            colors={[palette.primary]}
            progressBackgroundColor={palette.card}
          />
        }
      >
        <HomeHeader user={user} />
        {rows.length ? (
          <View style={styles.card}>
            {rows.map((row) => (
              <View key={row.label} style={styles.row}>
                <Text style={styles.label}>{row.label}</Text>
                <Text style={styles.value}>{row.value}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.page },
    content: { gap: 16, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 24 },
    card: { gap: 14, padding: 16, borderRadius: 20, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
    row: { gap: 2 },
    label: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: c.textSecondary },
    value: { fontFamily: "Poppins_500Medium", fontSize: 14, lineHeight: 21, color: c.textPrimary },
  });
