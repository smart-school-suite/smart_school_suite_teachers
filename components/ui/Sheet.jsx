import { Pressable, StyleSheet, Text, View } from "react-native";
import ActionSheet, { ScrollView } from "react-native-actions-sheet";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Back } from "../../assets/icons/Back";
import { SHEET_MOTION } from "../../constants/motion";
import { useSheetScrollStyle } from "../../hooks/useSheetScrollStyle";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";

/**
 * A bottom sheet in the teacher's theme: a title, scrolling content, and its
 * buttons kept in view. `onBack` adds a back button, for a step inside it.
 */
export default function Sheet(props) {
  return (
    <ThemeScope>
      <SheetFrame {...props} />
    </ThemeScope>
  );
}

function SheetFrame({ id, title, subtitle, children, footer, onBack }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const scrollStyle = useSheetScrollStyle(170);
  return (
    <ActionSheet id={id} gestureEnabled indicatorStyle={styles.handle} containerStyle={styles.container} {...SHEET_MOTION}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          {onBack ? (
            <Pressable onPress={onBack} hitSlop={12} accessibilityRole="button" accessibilityLabel="Back">
              <Back width={24} height={24} color={c.textPrimary} />
            </Pressable>
          ) : null}
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
        </View>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {children ? (
        <ScrollView style={scrollStyle} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      ) : null}
      <View style={[footer && styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>{footer}</View>
    </ActionSheet>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    container: { borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: c.sheet },
    handle: { width: 44, height: 5, backgroundColor: c.border, marginTop: 10 },
    header: { paddingHorizontal: 20, paddingTop: 12, gap: 2 },
    titleRow: { flexDirection: "row", alignItems: "center", gap: 12 },
    title: { flexShrink: 1, fontFamily: "Poppins_700Bold", fontSize: 20, lineHeight: 28, color: c.textPrimary },
    subtitle: { fontFamily: "Poppins_400Regular", fontSize: 14, lineHeight: 21, color: c.textSecondary },
    content: { paddingHorizontal: 20, paddingTop: 16, gap: 16 },
    footer: { paddingHorizontal: 20, paddingTop: 16, gap: 10 },
  });
