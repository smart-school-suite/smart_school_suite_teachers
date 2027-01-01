import { useLocalSearchParams, useRouter } from "expo-router";
import { Skeleton } from "moti/skeleton";
import { useEffect, useRef, useState } from "react";
import { RefreshControl, StyleSheet, Text, View } from "react-native";
import { useSelector } from "react-redux";
import InfoSection, { ProfileSectionTitle } from "../../components/profile/InfoSection";
import ProfilePhoto from "../../components/profile/ProfilePhoto";
import SchoolCard from "../../components/profile/SchoolCard";
import { Notice, SettingScreen } from "../../components/settings/SettingUi";
import { EmptyState, QueryError } from "../../components/ui/QueryState";
import { useAuth } from "../../context/authContext";
import { useTeacherSchools } from "../../hooks/api/profile/useTeacherSchools";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { getDisplayName, toPersonalSections } from "../../utils/teacher";

/** The teacher's account: their photo, their own details (some of which they can edit), and what each school lets them teach. */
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
  const { data: schools, isError, error, refetch } = useTeacherSchools();
  const { getAuthenticatedUser } = useAuth();
  const [pulled, setPulled] = useState(false);
  const refresh = async () => {
    setPulled(true);
    await Promise.allSettled([getAuthenticatedUser(), refetch()]);
    setPulled(false);
  };

  const { updated } = useLocalSearchParams();
  const scrollRef = useRef(null);
  const edit = (field) => router.push(field ? { pathname: "/profile/EditProfile", params: { field } } : "/profile/EditProfile");

  // Back from Edit profile after saving: say so for a few seconds.
  useEffect(() => {
    if (!updated) return undefined;
    scrollRef.current?.scrollTo({ y: 0, animated: true });
    const timer = setTimeout(() => router.setParams({ updated: undefined }), 4000);
    return () => clearTimeout(timer);
  }, [updated, router]);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/Home");
  };

  return (
    <SettingScreen
      title="My account"
      onBack={goBack}
      action={{ label: "Edit", accessibilityLabel: "Edit profile", onPress: () => edit() }}
      scrollRef={scrollRef}
      refreshControl={
        <RefreshControl refreshing={pulled} onRefresh={refresh} tintColor={c.primary} colors={[c.primary]} progressBackgroundColor={c.card} />
      }
    >
      {updated ? (
        <Notice tone="success" title="Profile updated">
          Your changes are saved.
        </Notice>
      ) : null}

      <View style={styles.hero}>
        <ProfilePhoto size={112} />
        <Text style={styles.name}>{getDisplayName(user) || "Teacher"}</Text>
        <Text style={styles.role}>{schools?.length > 1 ? `Instructor at ${schools.length} schools` : "Instructor"}</Text>
      </View>

      {toPersonalSections(user).map((section) => (
        <InfoSection key={section.title} title={section.title} rows={section.rows} onEdit={edit} />
      ))}

      {schools ? (
        schools.length ? (
          <View style={{ gap: 12 }}>
            <ProfileSectionTitle>{schools.length === 1 ? "Your school" : "Your schools"}</ProfileSectionTitle>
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
    name: { fontFamily: "Poppins_700Bold", fontSize: 22, lineHeight: 31, color: c.textPrimary, marginTop: 10, textAlign: "center" },
    role: { fontFamily: "Poppins_500Medium", fontSize: 14, lineHeight: 20, color: c.textSecondary, textAlign: "center" },
  });
