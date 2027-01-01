import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { BellLine } from "../../assets/icons/BellLine";
import { SettingLine } from "../../assets/icons/SettingLine";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { useUnreadNotificationCount } from "../../hooks/api/notification/useUnreadNotificationCount";
import { getDisplayName } from "../../utils/teacher";
import Avatar, { getAvatarSources, getInitials } from "../ui/Avatar";

function IconButton({ onPress, label, children }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}
    >
      {children}
    </Pressable>
  );
}

/** Signed-in teacher (from /me): avatar or initials and full name (opens My account), with Notifications and Settings on the right. */
export default function HomeHeader({ user }) {
  const styles = useThemedStyles(makeStyles);
  const colors = useColors();
  const router = useRouter();
  const name = getDisplayName(user);
  const { data: unread = 0 } = useUnreadNotificationCount();

  return (
    <View style={styles.row}>
      <Pressable
        onPress={() => router.push("/profile/Profile")}
        accessibilityRole="button"
        accessibilityLabel="Open your profile"
        style={({ pressed }) => [styles.identity, pressed && { opacity: 0.7 }]}
      >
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
          <Text style={styles.role} numberOfLines={1}>
            Instructor
          </Text>
        </View>
      </Pressable>
      <View style={styles.actions}>
        <IconButton
          label={unread ? `Notifications, ${unread} unread` : "Notifications"}
          onPress={() => router.push("/notification/Notification")}
        >
          <BellLine width={24} height={24} color={colors.textPrimary} />
          {unread ? (
            <View style={styles.badge} pointerEvents="none">
              <Text style={styles.badgeText}>{unread > 9 ? "9+" : unread}</Text>
            </View>
          ) : null}
        </IconButton>
        <IconButton label="Settings" onPress={() => router.push("/setting")}>
          <SettingLine width={24} height={24} color={colors.textPrimary} />
        </IconButton>
      </View>
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
    identity: { flexDirection: "row", alignItems: "center", gap: 12, flexShrink: 1 },
    name: { fontFamily: "Poppins_700Bold", fontSize: 17, lineHeight: 24, color: c.textPrimary },
    role: { fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 18, color: c.textSecondary },
    iconBtn: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
    iconBtnPressed: { backgroundColor: c.pressed },
    actions: { flexDirection: "row", alignItems: "center", gap: 4 },
    // The unread count on the bell: a pill that grows with "9+", ringed in the
    // page colour so it stands off the icon.
    badge: {
      position: "absolute",
      top: 1,
      right: 0,
      minWidth: 22,
      height: 22,
      paddingHorizontal: 5,
      borderRadius: 11,
      borderWidth: 2,
      borderColor: c.page,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: c.primary,
    },
    // Poppins' line box is about 1.4x its size: a line height of 15 for 11pt
    // text fits it, so the digits sit in the middle on both platforms. Android
    // would otherwise add font padding above and push them down.
    badgeText: {
      fontFamily: "Poppins_700Bold",
      fontSize: 11,
      lineHeight: 15,
      color: "#ffffff",
      textAlign: "center",
      textAlignVertical: "center",
      includeFontPadding: false,
      fontVariant: ["tabular-nums"],
    },
  });
