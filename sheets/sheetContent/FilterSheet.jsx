import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import Animated, { FadeIn } from "react-native-reanimated";
import { CalendarLine } from "../../assets/icons/CalendarLine";
import { Chevron } from "../../assets/icons/Chevron";
import { Level } from "../../assets/icons/Level";
import { SchoolLine } from "../../assets/icons/SchoolLine";
import { ChoiceGroup } from "../../components/ui/ChoiceGroup";
import SearchField from "../../components/ui/SearchField";
import Sheet from "../../components/ui/Sheet";
import { MOTION } from "../../constants/motion";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { classChoices, EVERYTHING, filterCount, schoolChoices, searchGroups, semesterChoices, settle } from "../../utils/scheduleScope";
import { branchLabel } from "../../utils/teaching";

const schoolName = (branch) => branchLabel(branch) || "Your school";

// One entry per filter; `groups` lists what it offers next to the others'
// choices. A new filter is a new entry here, and its key in the scope.
const FILTERS = [
  {
    key: "schoolId",
    label: "School",
    Icon: SchoolLine,
    all: { name: "All schools" },
    groups: (rows) => [{ options: schoolChoices(rows).map((s) => ({ id: s.id, name: schoolName(s.branch), hint: s.hint })) }],
  },
  {
    key: "classId",
    label: "Class",
    Icon: Level,
    all: { name: "All classes" },
    groups: (rows, scope) => {
      const schools = classChoices(rows, scope);
      // The school only needs saying when there are several.
      return schools.map((s) => ({ title: schools.length > 1 ? schoolName(s.branch) : undefined, options: s.options }));
    },
  },
  {
    key: "semesterKey",
    label: "Semester",
    Icon: CalendarLine,
    all: { name: "All semesters" },
    groups: (rows, scope) => [{ options: semesterChoices(rows, scope) }],
  },
];

// Longer lists than this can be searched.
const SEARCH_FROM = 8;

/**
 * Narrows a page to a school, a class or a semester. The filters are listed
 * with what is chosen; each opens its own list in the same sheet. Nothing
 * changes on the page until its button is pressed. Payload: { title, action
 * (the button), hints (what "all" means here, by filter), rows, scope,
 * onApply(scope) }, see utils/scheduleScope.js.
 */
export default function FilterSheet({ sheetId, payload }) {
  const { title = "Filter", action = "Show", hints = {}, rows = [], scope = EVERYTHING, onApply } = payload ?? {};
  const [draft, setDraft] = useState(scope);
  const [open, setOpen] = useState(null);
  const [query, setQuery] = useState("");
  const filter = FILTERS.find((f) => f.key === open);

  const show = (key) => {
    setQuery("");
    setOpen(key);
  };

  if (filter) {
    const groups = filter.groups(rows, draft);
    const long = groups.reduce((n, g) => n + g.options.length, 0) > SEARCH_FROM;
    const found = searchGroups(groups, query);
    const pick = (id) => {
      setDraft(settle(rows, { ...draft, [filter.key]: id }));
      show(null);
    };
    return (
      <Sheet id={sheetId} title={filter.label} onBack={() => show(null)}>
        <Animated.View key={filter.key} entering={FadeIn.duration(MOTION)} style={{ gap: 16 }}>
          {long ? <SearchField value={query} onChangeText={setQuery} placeholder={`Search ${filter.label.toLowerCase()}`} /> : null}
          {query.trim() ? null : <ChoiceGroup options={[{ id: null, ...filter.all, hint: hints[filter.key] }]} value={draft[filter.key]} onPick={pick} />}
          {found.map((group, i) => (
            <ChoiceGroup key={group.title ?? i} title={group.title} options={group.options} value={draft[filter.key]} onPick={pick} />
          ))}
          {found.length ? null : <Nothing query={query} />}
        </Animated.View>
      </Sheet>
    );
  }

  return (
    <Sheet
      id={sheetId}
      title={title}
      subtitle="Choose what you want to see."
      footer={
        <Buttons
          action={action}
          canReset={filterCount(draft) > 0}
          onReset={() => setDraft(EVERYTHING)}
          onApply={() => {
            onApply?.(draft);
            SheetManager.hide(sheetId);
          }}
        />
      }
    >
      <Animated.View entering={FadeIn.duration(MOTION)}>
        <Filters rows={rows} draft={draft} onOpen={show} />
      </Animated.View>
    </Sheet>
  );
}

function Nothing({ query }) {
  const styles = useThemedStyles(makeStyles);
  return <Text style={styles.nothing}>{`Nothing matches “${query.trim()}”.`}</Text>;
}

/** Each filter with what is chosen for it. */
function Filters({ rows, draft, onOpen }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.list}>
      {FILTERS.map(({ key, label, Icon, all, groups }, i) => {
        const chosen = draft[key]
          ? groups(rows, draft)
              .flatMap((g) => g.options)
              .find((o) => o.id === draft[key])
          : null;
        // A class needs its level, a semester its year; a school's hint is a count.
        const value = chosen ? [chosen.name, key === "schoolId" ? null : chosen.hint].filter(Boolean).join(" · ") : all.name;
        return (
          <Pressable
            key={key}
            onPress={() => onOpen(key)}
            accessibilityRole="button"
            accessibilityLabel={`${label}: ${value}`}
            style={({ pressed }) => [styles.row, i > 0 && styles.divider, pressed && { backgroundColor: c.pressed }]}
          >
            <View style={[styles.icon, chosen && { backgroundColor: c.primary }]}>
              <Icon width={20} height={20} color={chosen ? c.onPrimary : c.primaryText} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.label}>{label}</Text>
              <Text style={styles.value} numberOfLines={2}>
                {value}
              </Text>
            </View>
            <Chevron width={18} height={18} color={c.textMuted} style={{ flexShrink: 0, transform: [{ rotate: "180deg" }] }} />
          </Pressable>
        );
      })}
    </View>
  );
}

function Buttons({ action, canReset, onReset, onApply }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.buttons}>
      {canReset ? (
        <Pressable
          onPress={onReset}
          accessibilityRole="button"
          style={({ pressed }) => [styles.button, styles.reset, pressed && { backgroundColor: c.pressed }]}
        >
          <Text style={styles.resetText}>Reset</Text>
        </Pressable>
      ) : null}
      <Pressable
        onPress={onApply}
        accessibilityRole="button"
        style={({ pressed }) => [styles.button, styles.apply, pressed && { backgroundColor: c.primaryPressed }]}
      >
        <Text style={styles.applyText}>{action}</Text>
      </Pressable>
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    list: { borderRadius: 16, borderWidth: 1, borderColor: c.border, overflow: "hidden" },
    row: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 72, paddingVertical: 12, paddingHorizontal: 16 },
    divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
    icon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: c.primarySoft },
    label: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 19, color: c.textSecondary },
    value: { fontFamily: "Poppins_600SemiBold", fontSize: 15, lineHeight: 22, color: c.textPrimary },
    nothing: { paddingVertical: 24, textAlign: "center", fontFamily: "Poppins_400Regular", fontSize: 14, lineHeight: 21, color: c.textSecondary },
    buttons: { flexDirection: "row", gap: 12 },
    button: { height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center" },
    reset: { paddingHorizontal: 28, borderWidth: 1, borderColor: c.border },
    resetText: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.textPrimary },
    apply: { flex: 1, backgroundColor: c.primary },
    applyText: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.onPrimary },
  });
