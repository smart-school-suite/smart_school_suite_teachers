import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Back } from "../../assets/icons/Back";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { useStatusBarFor } from "../../theme/useStatusBarFor";

/**
 * The frame the settings screens share: a back button and centred title,
 * the scrolling content, and an optional footer pinned under it (the
 * screen's main action). `action` ({ label, onPress, accessibilityLabel })
 * is a text button on the right of the title.
 */
export function SettingScreen({ title, onBack, footer, action, scrollRef, refreshControl, children }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  useStatusBarFor(c);
  return (
    <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Go back" hitSlop={12} style={styles.back}>
          <Back width={22} height={22} color={c.textPrimary} />
        </Pressable>
        <Text style={styles.heading} accessibilityRole="header" numberOfLines={1}>
          {title}
        </Text>
        {action ? (
          <Pressable
            onPress={action.onPress}
            accessibilityRole="button"
            accessibilityLabel={action.accessibilityLabel ?? action.label}
            hitSlop={12}
            style={({ pressed }) => [styles.action, pressed && { opacity: 0.6 }]}
          >
            <Text style={styles.actionText}>{action.label}</Text>
          </Pressable>
        ) : null}
      </View>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={refreshControl}
      >
        {children}
      </ScrollView>
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </SafeAreaView>
  );
}

/** A full-width button: "solid" (the main action) or "outline". */
export function SettingButton({ label, onPress, variant = "solid", busy = false, disabled = false }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const outline = variant === "outline";
  return (
    <Pressable
      onPress={onPress}
      disabled={busy || disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: busy || disabled, busy }}
      style={({ pressed }) => [
        styles.button,
        outline && styles.outline,
        disabled && !busy && { opacity: 0.5 },
        pressed && !busy && { backgroundColor: outline ? c.pressed : c.primaryPressed },
      ]}
    >
      {busy ? <ActivityIndicator color={outline ? c.textPrimary : c.onPrimary} /> : <Text style={[styles.buttonText, outline && styles.outlineText]}>{label}</Text>}
    </Pressable>
  );
}

/** A tinted note: "info" (primary), "success", "warn" or "danger". */
export function Notice({ tone = "info", title, children }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const t = {
    info: { bg: c.primarySoft, border: c.primaryBorder, title: c.noteText, text: c.textSecondary },
    success: { bg: c.successSoft, border: c.successBorder, title: c.successText, text: c.textSecondary },
    warn: { bg: c.warnSoft, border: c.warnSoft, title: c.warnText, text: c.textSecondary },
    danger: { bg: c.dangerSoft, border: c.dangerBorder, title: c.dangerTitle, text: c.dangerBody },
  }[tone];
  return (
    <View style={[styles.notice, { backgroundColor: t.bg, borderColor: t.border }]}>
      {title ? <Text style={[styles.noticeTitle, { color: t.title }]}>{title}</Text> : null}
      {children ? <Text style={[styles.noticeText, { color: t.text }]}>{children}</Text> : null}
    </View>
  );
}

/** A section title with an optional caption on the right. */
export function SectionTitle({ title, caption }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.sectionHead}>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {title}
      </Text>
      {caption ? <Text style={styles.sectionCaption}>{caption}</Text> : null}
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    header: { minHeight: 44, justifyContent: "center", marginHorizontal: 20, marginTop: 6 },
    back: { position: "absolute", left: 0, zIndex: 1, padding: 4, marginLeft: -4 },
    action: { position: "absolute", right: 0, zIndex: 1, paddingVertical: 6, paddingHorizontal: 4 },
    actionText: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.scheme === "dark" ? c.primaryText : c.primary },
    heading: {
      fontFamily: "Poppins_700Bold",
      fontSize: 20,
      lineHeight: 28,
      color: c.textPrimary,
      textAlign: "center",
      paddingHorizontal: 48,
    },
    scroll: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32, gap: 18, flexGrow: 1 },
    footer: {
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 8,
      gap: 10,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: c.border,
      backgroundColor: c.background,
    },

    button: {
      minHeight: 50,
      borderRadius: 999,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 20,
      backgroundColor: c.primary,
    },
    buttonText: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.onPrimary },
    outline: { borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
    outlineText: { color: c.textPrimary },

    sectionHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 12 },
    sectionTitle: { fontFamily: "Poppins_700Bold", fontSize: 16, lineHeight: 24, color: c.textPrimary },
    sectionCaption: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.scheme === "dark" ? c.textSecondary : c.textMuted },

    notice: { gap: 6, padding: 14, borderRadius: 16, borderWidth: 1 },
    noticeTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 14, lineHeight: 20 },
    noticeText: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 19 },
  });
