import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { Star } from "../../assets/icons/Star";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { BranchLine, ClassLine } from "../ui/MetaLine";
import { CourseCodeRow, CourseTypePills } from "./courseParts";
import { richTextToPlain } from "../../utils/richText";

/** One course: code, type, title, a short description, its classes, school branch and credits. */
export default function CourseCard({ course, onPress }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);

  return (
    <Pressable
      onPress={onPress}
      // A nested <button> is invalid on web, and the card holds no other button.
      accessibilityRole={Platform.OS === "web" ? undefined : "button"}
      accessibilityLabel={`${course.title}, ${course.code}${course.joint ? ", joint course" : ""}, ${course.credit} credits`}
      accessibilityHint="Shows the course details"
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.topRow}>
        <CourseCodeRow code={course.code} joint={course.joint} />
        <CourseTypePills types={course.types} />
      </View>

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>
          {course.title}
        </Text>
        {course.description ? (
          <Text style={styles.description} numberOfLines={2}>
            {richTextToPlain(course.description)}
          </Text>
        ) : null}
      </View>

      <View style={styles.divider} />

      <View style={styles.footer}>
        <View style={styles.class}>
          <ClassLine classes={course.classes} />
        </View>
        <View style={styles.credits}>
          <Star width={14} height={14} color={c.primaryText} />
          <Text style={styles.creditsText}>
            {course.credit} {course.credit === 1 ? "credit" : "credits"}
          </Text>
        </View>
      </View>
      <BranchLine branch={course.branch} />
    </Pressable>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
  card: {
    gap: 12,
    padding: 16,
    borderRadius: 20,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
  },
  cardPressed: { backgroundColor: c.scheme === "dark" ? "#1f1f23" : c.pressed, borderColor: c.primaryBorder },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  body: { gap: 4 },
  title: { fontFamily: "Poppins_700Bold", fontSize: 17, lineHeight: 24, color: c.textPrimary },
  description: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 20, color: c.textSecondary },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: c.border },
  footer: { flexDirection: "row", alignItems: "center", gap: 10 },
  class: { flex: 1, minWidth: 0 },
  credits: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: c.primarySoft,
  },
  creditsText: { fontFamily: "Poppins_600SemiBold", fontSize: 12, color: c.primaryText },
  });
