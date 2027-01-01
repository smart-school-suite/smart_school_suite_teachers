import { useRouter } from "expo-router";
import { Skeleton } from "moti/skeleton";
import { RefreshControl, StyleSheet, Text, View } from "react-native";
import { useSelector } from "react-redux";
import ProfilePhoto from "../../components/profile/ProfilePhoto";
import SchoolCard from "../../components/profile/SchoolCard";
import { SettingScreen } from "../../components/settings/SettingUi";
import { EmptyState, QueryError } from "../../components/ui/QueryState";
import { useTeacherSchools } from "../../hooks/api/profile/useTeacherSchools";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { getDisplayName, usernameHandle } from "../../utils/teacher";

/** The teacher's account: their photo, and what each school lets them teach. */
export default function ProfileScreen() {
  return (
    <ThemeScope>
      <ProfileContent />
    </ThemeScope>
  );
}

function ProfileContent() {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const router = useRouter();
  const user = useSelector((state) => state.auth.user);
  const { data: schools, isError, error, refetch, isRefetching } = useTeacherSchools();
  const handle = usernameHandle(user?.username);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/setting");
  };

  return (
    <SettingScreen
      title="My account"
      onBack={goBack}
      refreshControl={
        <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={c.primary} colors={[c.primary]} progressBackgroundColor={c.card} />
      }
    >
      <View style={styles.hero}>
        <ProfilePhoto size={112} />
        <Text style={styles.name}>{getDisplayName(user) || "Teacher"}</Text>
        {handle ? <Text style={styles.handle}>{handle}</Text> : null}
      </View>

      {schools ? (
        schools.length ? (
          <View style={{ gap: 12 }}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              {schools.length === 1 ? "Your school" : "Your schools"}
            </Text>
            {schools.map((record) => (
              <SchoolCard key={record.school_branch?.id} record={record} />
            ))}
          </View>
        ) : (
          <EmptyState title="No school yet" message="The schools you work in will show here." />
        )
      ) : isError ? (
        <QueryError error={error} onRetry={refetch} />
      ) : (
        <View style={{ gap: 12 }} accessibilityLabel="Loading your schools">
          <Skeleton colorMode={c.scheme} width="100%" height={220} radius={20} />
          <Skeleton colorMode={c.scheme} width="100%" height={220} radius={20} />
        </View>
      )}
    </SettingScreen>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    hero: { alignItems: "center", gap: 2 },
    name: { fontFamily: "Poppins_700Bold", fontSize: 20, lineHeight: 28, color: c.textPrimary, marginTop: 10, textAlign: "center" },
    handle: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: 14,
      lineHeight: 20,
      color: c.scheme === "dark" ? c.primaryText : c.primary,
      textAlign: "center",
    },
    sectionTitle: {
      fontFamily: "Poppins_500Medium",
      fontSize: 12,
      letterSpacing: 0.8,
      textTransform: "uppercase",
      color: c.textSecondary,
      paddingHorizontal: 4,
    },
  });
