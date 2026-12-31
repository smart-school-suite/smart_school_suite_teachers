import { useEffect } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import ActionSheet, { ScrollView, SheetManager } from "react-native-actions-sheet";
import { useSelector } from "react-redux";
import { SchoolFilled } from "../../assets/icons/SchoolFilled";
import { useAuth } from "../../context/authContext";
import { useSchoolBranches } from "../../hooks/api/profile/useSchoolBranches";
import { useSheetPadding, useSheetScrollStyle } from "../../hooks/useSheetScrollStyle";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { branchOptions } from "../../utils/schoolBranches";

/**
 * Choose which of their school branches the teacher works in. Opened with
 * SheetManager.show("branch-sheet"). A branch where the account is not active
 * is listed, so it is clear why it can't be opened.
 */
export default function BranchSheet(props) {
  return (
    <ThemeScope>
      <BranchSheetBody {...props} />
    </ThemeScope>
  );
}

function BranchSheetBody(props) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const scrollStyle = useSheetScrollStyle(0);
  const padding = useSheetPadding();
  const teacherId = useSelector((state) => state.auth.user?.id);
  const { data } = useSchoolBranches(teacherId);
  const { switchBranch, loading, authError, clearAuthError } = useAuth();
  const options = branchOptions(data);
  const switching = loading.switchBranch;

  useEffect(() => clearAuthError("switchBranch"), [clearAuthError]);

  const pick = async (option) => {
    if (option.current || (await switchBranch(option.id))) SheetManager.hide(props.sheetId);
  };

  return (
    <ActionSheet id={props.sheetId} gestureEnabled indicatorStyle={styles.handle} containerStyle={styles.container}>
      <ScrollView style={scrollStyle} contentContainerStyle={[styles.content, padding.end]} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.headerIcon}>
            <SchoolFilled width={22} height={22} color={c.accentIcon} />
          </View>
          <Text style={[styles.title, { flex: 1 }]} accessibilityRole="header">
            School
          </Text>
          {switching ? <ActivityIndicator color={c.primary} /> : null}
        </View>

        {authError.switchBranch ? (
          <Text style={styles.error} accessibilityRole="alert">
            {authError.switchBranch}
          </Text>
        ) : null}

        <View style={styles.options} accessibilityRole="radiogroup">
          {options.map((option, i) => {
            const disabled = switching || !option.open;
            return (
              <Pressable
                key={option.id}
                onPress={() => pick(option)}
                disabled={disabled}
                accessibilityRole="radio"
                accessibilityState={{ checked: option.current, disabled }}
                accessibilityLabel={[option.name, option.hint].filter(Boolean).join(". ")}
                style={({ pressed }) => [
                  styles.option,
                  i < options.length - 1 && styles.divider,
                  !option.open && styles.closed,
                  pressed && { backgroundColor: c.pressed },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.optionLabel}>{option.name}</Text>
                  {option.hint ? <Text style={styles.optionHint}>{option.hint}</Text> : null}
                </View>
                <View style={[styles.radio, option.current && styles.radioOn]}>
                  {option.current ? <View style={styles.radioDot} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </ActionSheet>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
  container: { borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: c.sheet },
  handle: { width: 44, height: 5, backgroundColor: c.border, marginTop: 10 },
  content: { paddingHorizontal: 20, paddingTop: 16, gap: 16 },
  header: { flexDirection: "row", alignItems: "center", gap: 12 },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.primarySoft,
  },
  title: { fontFamily: "Poppins_700Bold", fontSize: 20, lineHeight: 28, color: c.textPrimary },
  options: { borderRadius: 16, borderWidth: 1, borderColor: c.border, overflow: "hidden" },
  option: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 64, paddingVertical: 10, paddingHorizontal: 16 },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
  closed: { opacity: 0.55 },
  error: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 20, color: c.dangerStrong },
  optionLabel: { fontFamily: "Poppins_600SemiBold", fontSize: 15, lineHeight: 22, color: c.textPrimary },
  optionHint: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: c.textSecondary },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: c.border,
    alignItems: "center",
    justifyContent: "center",
  },
  radioOn: { borderColor: c.primary },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: c.primary },
  });
