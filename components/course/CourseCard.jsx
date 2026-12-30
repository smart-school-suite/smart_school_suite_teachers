import { useRouter } from "expo-router";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { BranchLine, ClassLine } from "../ui/MetaLine";
import { JointCount } from "./courseParts";
import { materialsPage } from "../../utils/materials";
import CourseMaterials from "./CourseMaterials";
import CourseStats from "./CourseStats";

/**
 * One course. Read in this order: its title, who it is for, its numbers, then
 * the materials shared with its students and the button to add or manage them.
 * The description is in its details. `showBranch` false leaves out the school
 * when the page already says which it is.
 */
export default function CourseCard({ course, onPress, showBranch = true }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const router = useRouter();
  const eyebrow = [course.code, ...course.types.map((t) => t.label)].filter(Boolean).join(" · ");
  const students = course.students == null ? "" : `, ${course.students} ${course.students === 1 ? "student" : "students"}`;

  return (
    <Pressable
      onPress={onPress}
      // A nested <button> is invalid on web.
      accessibilityRole={Platform.OS === "web" ? undefined : "button"}
      accessibilityLabel={`${course.title}, ${course.code}${course.joint ? ", joint course" : ""}${students}, ${course.credit} credits`}
      accessibilityHint="Shows the course details"
      style={({ pressed }) => [styles.card, pressed && { backgroundColor: c.pressed }]}
    >
      <View style={{ gap: 4 }}>
        {eyebrow ? (
          <Text style={styles.eyebrow} numberOfLines={1}>
            {eyebrow}
          </Text>
        ) : null}
        <Text style={styles.title} numberOfLines={2}>
          {course.title}
        </Text>
      </View>

      <View style={{ gap: 8 }}>
        {course.classes.length > 1 ? <JointCount classes={course.classes} /> : <ClassLine classes={course.classes} />}
        {showBranch ? <BranchLine branch={course.branch} /> : null}
      </View>

      <View style={styles.stats}>
        <CourseStats course={course} />
      </View>

      <CourseMaterials course={course} onPress={() => router.push(materialsPage(course))} />
    </Pressable>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    card: { gap: 14, padding: 20, borderRadius: 24, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
    eyebrow: { fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 20, color: c.textSecondary },
    title: { fontFamily: "Poppins_700Bold", fontSize: 19, lineHeight: 27, color: c.textPrimary },
    stats: { paddingTop: 16, marginTop: 2, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
  });
