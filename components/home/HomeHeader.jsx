import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SettingLine } from "../../assets/icons/SettingLine";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { getDisplayName, usernameHandle } from "../../utils/teacher";
import Avatar, { getAvatarSources, getInitials } from "../ui/Avatar";

/** Signed-in teacher (from /me): avatar or initials, full name and @username, with Settings on the right. */
export default function HomeHeader({ user }) {
  const styles = useThemedStyles(makeStyles);
  const colors = useColors();
  const router = useRouter();
  const name = getDisplayName(user);
  const handle = usernameHandle(user?.username);

  return (
    <View style={styles.row}>
      <View style={styles.identity}>
        <Avatar
          sources={getAvatarSources(user)}
          initials={getInitials(user?.first_name, user?.last_name, user?.name)}
          size={48}
          accessibilityLabel={name ? `${name}'s profile picture` : "Profile picture"}
        />
        <View style={{ flexShrink: 1 }}>
          <Text style={styles.name} numberOfLines={1}>
            {name || "Teacher"}
          </Text>
          {handle ? (
            <Text style={styles.handle} numberOfLines={1}>
              {handle}
            </Text>
          ) : null}
        </View>
      </View>
      <Pressable
        onPress={() => router.push("/setting")}
        accessibilityRole="button"
        accessibilityLabel="Settings"
        hitSlop={6}
        style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}
      >
        <SettingLine width={24} height={24} color={colors.textPrimary} />
      </Pressable>
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
    identity: { flexDirection: "row", alignItems: "center", gap: 12, flexShrink: 1 },
    name: { fontFamily: "Poppins_700Bold", fontSize: 17, lineHeight: 24, color: c.textPrimary },
    handle: { fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 18, color: c.textSecondary },
    iconBtn: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
    iconBtnPressed: { backgroundColor: c.pressed },
  });
