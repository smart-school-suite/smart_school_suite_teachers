import { useRouter } from "expo-router";
import { Skeleton } from "moti/skeleton";
import { memo, useEffect, useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, SectionList, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, LinearTransition } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { Announcement } from "../../assets/icons/Announcement";
import { Back } from "../../assets/icons/Back";
import { BellLine } from "../../assets/icons/BellLine";
import { CalendarLine } from "../../assets/icons/CalendarLine";
import { ElectionFilled } from "../../assets/icons/ElectionFilled";
import { ExamLine } from "../../assets/icons/ExamLine";
import { ExamScoreLine } from "../../assets/icons/ExamScoreLine";
import { FlagLine } from "../../assets/icons/FlagLine";
import SegmentedControl from "../../components/ui/SegmentedControl";
import { EmptyState, QueryError } from "../../components/ui/QueryState";
import { useGetAllNotifications } from "../../hooks/api/notification/useGetAllNotification";
import { useMarkNotificationsRead } from "../../hooks/api/notification/useMarkNotificationsRead";
import { useSeenNotifications } from "../../hooks/api/notification/useSeenNotifications";
import { MOTION } from "../../constants/motion";
import { actionLabel, CATEGORY_LABELS, groupByDay, parseBold, toNotificationList } from "../../utils/notifications";
import { colorPrimitives as cp } from "../../constants/theme";
import { softTone } from "../../theme/palette";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { useStatusBarFor } from "../../theme/useStatusBarFor";
import { timeAgo } from "../../utils/schedule";

// Icon and soft tint per kind of notification, so the list can be scanned
// by colour before reading. On a dark page the tints are lifted to stay
// readable (see softTone).
const CATEGORY_STYLE = {
  result: { Icon: ExamScoreLine, fg: cp.fern[700], bg: cp.fern[100] },
  exam: { Icon: ExamLine, fg: cp.primary[700], bg: cp.primary[100] },
  timetable: { Icon: CalendarLine, fg: "#0e7490", bg: cp.info[100] },
  event: { Icon: FlagLine, fg: "#6d43c7", bg: "#ebe3fd" },
  election: { Icon: ElectionFilled, fg: cp.primary[700], bg: cp.primary[100] },
  announcement: { Icon: Announcement, fg: cp.primary[700], bg: cp.primary[100] },
  general: { Icon: BellLine, fg: cp.light.colorTextSecondary, bg: "#e6ecf0" },
};

const categoryLook = (category, palette) => {
  const base = CATEGORY_STYLE[category] ?? CATEGORY_STYLE.general;
  const tone = softTone(base.fg, base.bg, palette);
  return { Icon: base.Icon, fg: tone.color, bg: tone.backgroundColor };
};

function RichText({ text, style, boldStyle, numberOfLines }) {
  return (
    <Text style={style} numberOfLines={numberOfLines}>
      {parseBold(text).map((part, i) =>
        part.bold ? (
          <Text key={i} style={boldStyle}>
            {part.text}
          </Text>
        ) : (
          part.text
        )
      )}
    </Text>
  );
}

// A flat row: no card or fill. Unread ones say so with a dot and a bolder
// title, and rows are split by hairlines that start where the text does.
const NotificationRow = memo(function NotificationRow({ item, now, last, onRead }) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const palette = useColors();
  const styles = useThemedStyles(makeStyles);
  const look = categoryLook(item.category, palette);
  const { Icon } = look;
  const when = item.createdAt ? timeAgo(item.createdAt, now) : "";
  const long = !item.route && item.body.length > 120;

  // Tapping reads it, then opens what it is about or shows all of its text.
  const press = () => {
    if (!item.read) onRead([item.id]);
    if (item.route) router.push(item.route);
    else if (long) setExpanded((v) => !v);
  };
  const pressable = Boolean(item.route) || long || !item.read;

  return (
    <Animated.View entering={FadeIn.duration(MOTION)} layout={LinearTransition.duration(MOTION)}>
      <Pressable
        onPress={press}
        disabled={!pressable}
        accessibilityRole={pressable ? "button" : undefined}
        accessibilityState={long ? { expanded } : undefined}
        accessibilityHint={item.route ? actionLabel(item.route) : item.read ? undefined : "Marks it as read"}
        accessibilityLabel={`${item.read ? "" : "Unread. "}${CATEGORY_LABELS[item.category]}. ${
          item.title
        }. ${item.body.replace(/\*\*/g, "")}. ${when}`}
        style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      >
        <View style={[styles.icon, { backgroundColor: look.bg }]}>
          <Icon width={20} height={20} color={look.fg} />
        </View>

        <View style={[styles.content, !last && styles.divider]}>
          <View style={styles.titleRow}>
            <Text style={[styles.title, item.read && styles.titleRead]} numberOfLines={2}>
              {item.title}
            </Text>
            {!item.read ? <View style={styles.unreadDot} /> : null}
          </View>
          {item.body ? (
            <RichText
              text={item.body}
              style={styles.body}
              boldStyle={styles.bodyBold}
              numberOfLines={long && !expanded ? 3 : undefined}
            />
          ) : null}
          <View style={styles.metaRow}>
            <Text style={[styles.category, { color: look.fg }]}>{CATEGORY_LABELS[item.category]}</Text>
            {when ? <Text style={styles.time}>· {when}</Text> : null}
            {item.route ? (
              <Text style={styles.more}>{actionLabel(item.route)}</Text>
            ) : long ? (
              <Text style={styles.more}>{expanded ? "Show less" : "Show more"}</Text>
            ) : null}
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
});

function LoadingList() {
  const mode = useColors().scheme;
  return (
    <View style={{ gap: 20, paddingTop: 8 }}>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <View key={i} style={{ flexDirection: "row", gap: 12 }}>
          <Skeleton colorMode={mode} width={40} height={40} radius="round" />
          <View style={{ flex: 1, gap: 8 }}>
            <Skeleton colorMode={mode} width="70%" height={14} />
            <Skeleton colorMode={mode} width="100%" height={10} />
            <Skeleton colorMode={mode} width="85%" height={10} />
          </View>
        </View>
      ))}
    </View>
  );
}

/** Notifications follow the teacher's dark mode choice. */
export default function NotificationScreen() {
  return (
    <ThemeScope>
      <NotificationContent />
    </ThemeScope>
  );
}

function NotificationContent() {
  const router = useRouter();
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  useStatusBarFor(c);
  const { data, isLoading, isError, error, refetch } = useGetAllNotifications();
  const markRead = useMarkNotificationsRead();
  const seenProps = useSeenNotifications();
  const [filter, setFilter] = useState("all");
  // Only for a pull: the list is also asked for again after marking some read.
  const [pulled, setPulled] = useState(false);
  const refresh = async () => {
    setPulled(true);
    await refetch();
    setPulled(false);
  };
  const now = new Date();

  const all = useMemo(() => toNotificationList(data?.data), [data]);
  const unreadCount = all.filter((n) => !n.read).length;
  // Ones that were unread while the screen is open stay under "Unread" until
  // it closes, so the list doesn't shrink under the teacher's finger.
  const [wasUnread, setWasUnread] = useState(() => new Set());
  useEffect(() => {
    const fresh = all.filter((n) => !n.read && !wasUnread.has(n.id));
    if (fresh.length) setWasUnread((prev) => new Set([...prev, ...fresh.map((n) => n.id)]));
  }, [all, wasUnread]);
  const visible = filter === "unread" ? all.filter((n) => !n.read || wasUnread.has(n.id)) : all;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const sections = useMemo(() => groupByDay(visible, now).map((g) => ({ title: g.title, data: g.items })), [visible]);

  let body;
  if (isLoading) body = <LoadingList />;
  else if (isError) body = <QueryError error={error} onRetry={refetch} />;
  else if (!visible.length)
    body =
      filter === "unread" && all.length ? (
        <EmptyState
          mascot="happy"
          title="You're all caught up"
          message="No unread notifications. Older ones are under All."
        />
      ) : (
        <EmptyState
          mascot="happy"
          title="No notifications yet"
          message="Timetable changes, exams and school news will show up here."
        />
      );

  const refreshControl = (
    <RefreshControl refreshing={pulled} onRefresh={refresh} tintColor={c.primary} colors={[c.primary]} progressBackgroundColor={c.card} />
  );

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <View style={styles.top}>
        {/* As in Settings: the title is centred on the screen, with the back
            chevron at the left edge of the same row and "Mark all read" at
            the right, while anything is unread. */}
        <View style={styles.header}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace("/Home"))}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={12}
            style={styles.back}
          >
            <Back width={22} height={22} color={c.textPrimary} />
          </Pressable>
          <Text style={styles.heading} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>
            Notifications
          </Text>
          {unreadCount ? (
            <Pressable
              onPress={() => markRead.mutate()}
              disabled={markRead.isPending}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`Mark all ${unreadCount} as read`}
              style={({ pressed }) => [styles.markAll, pressed && { opacity: 0.6 }]}
            >
              <Text style={styles.markAllText}>Mark all read</Text>
            </Pressable>
          ) : null}
        </View>

        {all.length ? (
          <SegmentedControl
            accessibilityLabel="Show notifications"
            value={filter}
            onChange={setFilter}
            segments={[
              { id: "all", label: "All", count: all.length },
              { id: "unread", label: "Unread", count: unreadCount },
            ]}
          />
        ) : null}

      </View>

      {body ? (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.message} refreshControl={refreshControl}>
          {body}
        </ScrollView>
      ) : (
        <SectionList
          key={filter}
          style={{ flex: 1 }}
          contentContainerStyle={styles.list}
          sections={sections}
          keyExtractor={(item) => item.id}
          stickySectionHeadersEnabled={false}
          refreshControl={refreshControl}
          {...seenProps}
          renderSectionHeader={({ section }) => (
            <Text style={styles.groupTitle} accessibilityRole="header">
              {section.title}
            </Text>
          )}
          renderSectionFooter={() => <View style={styles.groupGap} />}
          renderItem={({ item, index, section }) => (
            <NotificationRow item={item} now={now} last={index === section.data.length - 1} onRead={markRead.mutate} />
          )}
        />
      )}
    </SafeAreaView>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    top: {
      paddingHorizontal: 20,
      paddingTop: 10,
      paddingBottom: 12,
      gap: 14,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    header: { minHeight: 44, justifyContent: "center" },
    back: { position: "absolute", left: 0, zIndex: 1, padding: 4, marginLeft: -4 },
    // Room is kept on both sides so the centred title never runs under
    // "Mark all read".
    heading: {
      fontFamily: "Poppins_700Bold",
      fontSize: 20,
      lineHeight: 28,
      color: c.textPrimary,
      textAlign: "center",
      paddingHorizontal: 100,
    },
    markAll: { position: "absolute", right: 0, zIndex: 1, paddingVertical: 6 },
    markAllText: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.scheme === "dark" ? c.primaryText : c.primary },
    message: { paddingTop: 16, paddingBottom: 40, gap: 20, flexGrow: 1 },
    list: { paddingTop: 16, paddingBottom: 20 },
    groupGap: { height: 20 },
    groupTitle: {
      paddingHorizontal: 20,
      paddingBottom: 2,
      fontFamily: "Poppins_600SemiBold",
      fontSize: 13,
      color: c.scheme === "dark" ? c.textSecondary : c.textMuted,
    },
    row: { flexDirection: "row", gap: 14, paddingHorizontal: 20, paddingTop: 16 },
    rowPressed: { backgroundColor: c.pressed },
    icon: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
    content: { flex: 1, minWidth: 0, gap: 4, paddingBottom: 16 },
    divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
    titleRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
    title: { flex: 1, fontFamily: "Poppins_600SemiBold", fontSize: 15, lineHeight: 21, color: c.textPrimary },
    titleRead: { fontFamily: "Poppins_500Medium", color: c.textSecondary },
    unreadDot: { width: 8, height: 8, borderRadius: 4, marginTop: 7, backgroundColor: c.primary },
    body: { fontFamily: "Poppins_400Regular", fontSize: 14, lineHeight: 21, color: c.textSecondary },
    bodyBold: { fontFamily: "Poppins_600SemiBold", color: c.textPrimary },
    metaRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 4, marginTop: 2 },
    category: { fontFamily: "Poppins_600SemiBold", fontSize: 12 },
    time: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.scheme === "dark" ? c.textSecondary : c.textMuted },
    more: { marginLeft: "auto", fontFamily: "Poppins_600SemiBold", fontSize: 12, color: c.scheme === "dark" ? c.primaryText : c.primary },
  });
