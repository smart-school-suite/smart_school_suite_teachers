import { useRouter } from "expo-router";
import { Skeleton } from "moti/skeleton";
import { useCallback, useMemo, useState } from "react";
import {
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { CalendarLine } from "../../assets/icons/CalendarLine";
import { Dash } from "../../assets/icons/Dash";
import { HeartLine } from "../../assets/icons/HeartLine";
import { HeartFilled } from "../../assets/icons/HeartFilled";
import { ExamCard } from "../../components/card/Exam";
import HomeHeader from "../../components/home/HomeHeader";
import { useAuth } from "../../context/authContext";
import Announcement from "../../components/home/Announcement";
import LiveTimetable from "../../components/home/LiveTimetable";
import SectionHeader from "../../components/home/SectionHeader";
import { useGetAnnouncementLabels } from "../../hooks/api/announcement/useGetAnnouncementLabel";
import { useMarkAnnouncementSeen, useTeacherAnnouncements } from "../../hooks/api/announcement/useTeacherAnnouncements";
import { useTeacherExams } from "../../hooks/api/exam/useTeacherExams";
import { useToggleSchoolEventLike, useUpcomingSchoolEvents } from "../../hooks/api/event/useSchoolEvents";
import { useTeacherTimetable } from "../../hooks/api/timetable/useTeacherTimetable";
import { pickUpcomingExam } from "../../utils/homeData";
import { toEventCards } from "../../utils/eventData";
import { describeApiError } from "../../utils/safe";
import { useNow } from "../../hooks/useNow";
import { BranchLine } from "../../components/ui/MetaLine";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { useStatusBarFor } from "../../theme/useStatusBarFor";

// Shown for an event without a picture.
const EVENT_IMAGE = require("../../assets/images/event-img.jpg");

/** One school event: its picture, title, dates and likes. Tap it to open the event, the heart to like it. */
function EventCard({ event, width, onLike, onOpen }) {
  const palette = useColors();
  const styles = useThemedStyles(makeStyles);
  const Heart = event.liked ? HeartFilled : HeartLine;
  return (
    <View style={[styles.event, { width }]}>
      <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={`${event.title}, open the event`} style={({ pressed }) => pressed && { opacity: 0.9 }}>
        <Image source={event.image ? { uri: event.image } : EVENT_IMAGE} style={styles.eventImage} />
      </Pressable>
      <View style={styles.eventRow}>
        <Pressable onPress={onOpen} accessibilityRole="button" style={styles.eventText}>
          <Text style={styles.eventTitle} numberOfLines={2}>{event.title}</Text>
          <View style={styles.eventDates}>
            <CalendarLine width={14} height={14} color={palette.textPrimary} />
            <View style={styles.eventDateRange}>
              <Text style={styles.eventDate}>{event.startLabel}</Text>
              {event.endLabel ? (
                <>
                  <Dash width={14} height={14} color={palette.textPrimary} />
                  <Text style={styles.eventDate}>{event.endLabel}</Text>
                </>
              ) : null}
            </View>
          </View>
          {event.location ? (
            <Text style={styles.eventMeta} numberOfLines={1}>
              {event.ongoing ? "Happening now · " : ""}
              {event.location}
            </Text>
          ) : event.ongoing ? (
            <Text style={styles.eventMeta}>Happening now</Text>
          ) : null}
          <BranchLine branch={event.branch} />
        </Pressable>
        <Pressable
          onPress={onLike}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityState={{ selected: event.liked }}
          accessibilityLabel={`${event.liked ? "Unlike" : "Like"} ${event.title}, ${event.likes} ${event.likes === 1 ? "like" : "likes"}`}
          style={({ pressed }) => [styles.eventLikes, pressed && { opacity: 0.6 }]}
        >
          <Text style={styles.eventTitle}>{event.likes}</Text>
          <Heart width={24} height={24} color={event.liked ? "#e0245e" : palette.textPrimary} />
        </Pressable>
      </View>
    </View>
  );
}

/** A compact message in place of a section's cards: empty, or failed with a retry. */
function SectionNotice({ title, message, onRetry }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.notice}>
      <Text style={styles.noticeTitle}>{title}</Text>
      {message ? <Text style={styles.noticeText}>{message}</Text> : null}
      {onRetry ? (
        <Pressable onPress={onRetry} accessibilityRole="button" style={({ pressed }) => [styles.retry, pressed && { opacity: 0.85 }]}>
          <Text style={styles.retryText}>Try again</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function SectionLoading({ width, height }) {
  const mode = useColors().scheme;
  return (
    <View style={{ flexDirection: "row", gap: 12 }}>
      <Skeleton colorMode={mode} width={width} height={height} radius={20} />
      <Skeleton colorMode={mode} width={60} height={height} radius={20} />
    </View>
  );
}

/** A query's loading or error notice, or null once it has data. */
function queryNotice(query, { width, height }) {
  if (query.isLoading) return <SectionLoading width={width} height={height} />;
  if (query.isError && !query.data) {
    const { title, message } = describeApiError(query.error);
    return <SectionNotice title={title} message={message} onRetry={() => query.refetch()} />;
  }
  return null;
}

/**
 * Home follows the teacher's dark mode choice, so everything in it reads its
 * colours from this scope.
 */
function HomeScreen() {
  return (
    <ThemeScope>
      <HomeContent />
    </ThemeScope>
  );
}

function HomeContent() {
  const palette = useColors();
  const styles = useThemedStyles(makeStyles);
  useStatusBarFor(palette);
  const router = useRouter();
  const authUser = useSelector((state) => state.auth.user);
  const { getAuthenticatedUser } = useAuth();
  // Shares its cache with the Schedule tab.
  const timetable = useTeacherTimetable(authUser?.id);
  const refetchTimetable = timetable.refetch;
  const announcements = useTeacherAnnouncements(authUser?.id);
  const announcementLabels = useGetAnnouncementLabels();
  const markSeen = useMarkAnnouncementSeen(authUser?.id);
  // Shares its cache with the Exams tab.
  const exams = useTeacherExams(authUser?.id);
  const upcomingExam = useMemo(() => pickUpcomingExam(exams.data?.data), [exams.data]);
  const { refetch: refetchAnnouncements } = announcements;
  const { refetch: refetchExams } = exams;
  // Phases and countdowns follow the clock.
  const now = useNow(60000);
  const eventsQuery = useUpcomingSchoolEvents(authUser?.id);
  const events = useMemo(() => toEventCards(eventsQuery.data?.data, now), [eventsQuery.data, now]);
  const toggleLike = useToggleSchoolEventLike(authUser?.id);
  const { refetch: refetchEvents } = eventsQuery;
  const { width: screenWidth } = useWindowDimensions();
  const eventWidth = Math.min(Math.round(screenWidth * 0.85), 350);
  const eventsNotice = queryNotice(eventsQuery, { width: eventWidth, height: 340 });
  const [refreshing, setRefreshing] = useState(false);
  // Pull down to reload the teacher's details and their timetable,
  // announcements, exams and events.
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.allSettled([
        getAuthenticatedUser(),
        refetchTimetable(),
        refetchAnnouncements(),
        refetchExams(),
        refetchEvents(),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [getAuthenticatedUser, refetchTimetable, refetchAnnouncements, refetchExams, refetchEvents]);
  return (
    <>
      <SafeAreaView style={styles.screen}>
        <ScrollView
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
          <View style={styles.content}>
            <HomeHeader user={authUser} />
            <LiveTimetable query={timetable} />
            <Announcement
              query={announcements}
              labelsQuery={announcementLabels}
              onSeen={(id) => markSeen.mutate(id)}
            />
            {upcomingExam ? (
              <View style={{ gap: 12 }}>
                <SectionHeader
                  title="Upcoming exam"
                  actionLabel="See all"
                  onAction={() => router.push("/Exam")}
                />
                {/* Tapping the card opens the exam details drawer. */}
                <ExamCard {...upcomingExam} />
              </View>
            ) : null}
            <View style={styles.events}>
              <SectionHeader title="School Events" />
              {eventsNotice ??
                (events.length ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    snapToInterval={eventWidth + 12}
                    decelerationRate="fast"
                    contentContainerStyle={{ columnGap: 12, paddingRight: 20 }}
                  >
                    {events.map((event) => (
                      <EventCard
                        key={event.id}
                        event={event}
                        width={eventWidth}
                        onLike={() => toggleLike.mutate(event.id)}
                        onOpen={() => router.push({ pathname: "/event/[eventId]", params: { eventId: event.id } })}
                      />
                    ))}
                  </ScrollView>
                ) : (
                  <SectionNotice title="No upcoming events" message="Events your school invites you to will show here." />
                ))}
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </>
  );
}
export default HomeScreen;

// Sizes follow the shared utility styles the page used before (gaps 16/8/4/12, text 14).
const makeStyles = (c) =>
  StyleSheet.create({
    screen: { flex: 1, flexDirection: "column", gap: 16, backgroundColor: c.page },
    content: { flex: 1, flexDirection: "column", gap: 16, paddingInline: 20, paddingTop: 10 },
    events: { flexDirection: "column", gap: 8, width: "100%" },
    event: { flexDirection: "column", gap: 12, height: "auto", maxHeight: 460 },
    eventImage: { width: "100%", height: 260, borderRadius: 24, backgroundColor: c.card },
    eventRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    eventText: { flexDirection: "column", gap: 4, flexShrink: 1 },
    eventTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.textPrimary },
    eventDates: { flexDirection: "row", alignItems: "center", gap: 8 },
    eventDateRange: { flexDirection: "row", alignItems: "center", gap: 4 },
    eventDate: { fontFamily: "Poppins_500Medium", fontSize: 14, letterSpacing: 0.2, lineHeight: 20, color: c.textPrimary },
    eventLikes: { flexDirection: "row", gap: 8, alignItems: "center", paddingLeft: 12 },
    eventMeta: { fontFamily: "Poppins_400Regular", fontSize: 13, color: c.textSecondary },
    notice: {
      alignItems: "center",
      gap: 4,
      paddingVertical: 28,
      paddingHorizontal: 24,
      borderRadius: 20,
      borderWidth: 1,
      borderStyle: "dashed",
      borderColor: c.border,
      backgroundColor: c.card,
    },
    noticeTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.textPrimary },
    noticeText: { fontFamily: "Poppins_400Regular", fontSize: 13, textAlign: "center", color: c.scheme === "dark" ? c.textSecondary : c.textMuted },
    retry: { marginTop: 8, paddingHorizontal: 18, paddingVertical: 8, borderRadius: 999, backgroundColor: c.primary },
    retryText: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: "#ffffff" },
  });
