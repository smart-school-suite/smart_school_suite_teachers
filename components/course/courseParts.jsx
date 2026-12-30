import { StyleSheet, Text, View } from "react-native";
import { Level } from "../../assets/icons/Level";
import { tagTone } from "../../theme/palette";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { TAG_COLORS } from "../../utils/tagColors";
import Pill from "../home/Pill";

/** The course code in a small monospaced-looking chip. */
export function CourseCode({ code, large = false }) {
  const styles = useThemedStyles(makeStyles);
  if (!code) return null;
  return (
    <View style={[styles.code, large && styles.codeLarge]}>
      <Text style={[styles.codeText, large && styles.codeTextLarge]}>{code}</Text>
    </View>
  );
}

/** "Joint" tag for a course taught to several classes together. */
export function JointPill() {
  const tone = tagTone(TAG_COLORS.teal, useColors());
  return <Pill label="Joint" color={tone.color} backgroundColor={tone.backgroundColor} />;
}

/** How many specialties share a joint lesson; its details list them. */
export function JointCount({ classes = [], faded = false }) {
  const c = useColors();
  const tone = tagTone(TAG_COLORS.teal, c);
  const color = faded ? c.textMuted : tone.color;
  return (
    <Pill
      icon={<Level width={16} height={16} color={color} />}
      label={`${new Set(classes.map((s) => s.specialty_id)).size} specialties`}
      color={color}
      backgroundColor={faded ? c.cardMuted : tone.backgroundColor}
    />
  );
}

/** The course code, followed by a Joint tag when the course is shared. */
export function CourseCodeRow({ code, joint, large = false }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.codeRow}>
      <CourseCode code={code} large={large} />
      {joint ? <JointPill /> : null}
    </View>
  );
}

/** The classes that take a joint course together, one per row. */
export function JointCourseCard({ classes = [] }) {
  const styles = useThemedStyles(makeStyles);
  const teal = tagTone(TAG_COLORS.teal, useColors());
  return (
    <View style={styles.joint}>
      <Text style={styles.jointText}>
        {classes.length
          ? "You teach this course to these classes together:"
          : "You teach this course to several classes together."}
      </Text>
      {classes.map((s) => (
        <View key={s.specialty_id} style={styles.sharedRow}>
          <View style={styles.sharedIcon}>
            <Level width={16} height={16} color={teal.color} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.sharedName}>{s.specialty_name}</Text>
            {s.level_name ? <Text style={styles.sharedLevel}>{s.level_name}</Text> : null}
          </View>
          {s.students_count == null ? null : (
            <Text style={styles.sharedCount}>{`${s.students_count} ${s.students_count === 1 ? "student" : "students"}`}</Text>
          )}
        </View>
      ))}
    </View>
  );
}

/** One pill per course type, in the type's own colours. */
export function CourseTypePills({ types }) {
  const styles = useThemedStyles(makeStyles);
  const colors = useColors();
  if (!types?.length) return null;
  return (
    <View style={styles.types}>
      {types.map((t) => {
        const tone = tagTone(t, colors);
        return <Pill key={t.id} label={t.label} color={tone.color} backgroundColor={tone.backgroundColor} />;
      })}
    </View>
  );
}

/**
 * What an exam paper is to the teacher: a paper of their own course, one
 * they invigilate, or both. Nothing for a lesson or someone else's paper.
 */
export function PaperPills({ paper }) {
  const c = useColors();
  if (!paper?.paper) return null;
  return (
    <>
      {paper.is_invigilating ? <Pill label="Invigilating" {...tagTone(TAG_COLORS.violet, c)} /> : null}
      {paper.is_my_course ? <Pill label="Your course" {...tagTone(TAG_COLORS.indigo, c)} /> : null}
    </>
  );
}

// Colours come from the theme scope (light outside one).
const makeStyles = (c) => StyleSheet.create({
  code: {
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: c.cardMuted,
    borderWidth: 1,
    borderColor: c.border,
  },
  codeLarge: { paddingVertical: 4, paddingHorizontal: 10 },
  codeText: { fontFamily: "Poppins_600SemiBold", fontSize: 12, letterSpacing: 0.6, color: c.textSecondary },
  codeTextLarge: { fontSize: 13 },
  codeRow: { flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 0 },
  types: { flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", gap: 6, flexShrink: 1 },
  joint: {
    gap: 10,
    padding: 14,
    borderRadius: 16,
    backgroundColor: tagTone(TAG_COLORS.teal, c).backgroundColor,
  },
  jointText: { fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 20, color: c.textSecondary },
  sharedRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  sharedIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: c.card,
    alignItems: "center",
    justifyContent: "center",
  },
  sharedName: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.textPrimary },
  sharedCount: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.textSecondary },
  sharedLevel: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.textMuted },
});
