import { StyleSheet, Text, View } from "react-native";
import Sheet from "../../components/ui/Sheet";
import { useThemedStyles } from "../../theme/ThemeScope";
import { branchLabel } from "../../utils/teaching";

/** Which schools and classes the schedule can't show yet, and why. Payload: { items } (see missingIn). */
export default function MissingLessonsSheet({ sheetId, payload }) {
  return (
    <Sheet id={sheetId} title="Not on your schedule yet" subtitle="These lessons appear here once the school opens them.">
      <Items items={payload?.items ?? []} />
    </Sheet>
  );
}

function Items({ items }) {
  const styles = useThemedStyles(makeStyles);
  return items.map((item) => (
    <View key={item.id} style={styles.item} accessible>
      <Text style={styles.title}>{item.title || branchLabel(item.branch)}</Text>
      {item.title ? <Text style={styles.text}>{branchLabel(item.branch)}</Text> : null}
      <Text style={styles.text}>{item.detail}</Text>
    </View>
  ));
}

const makeStyles = (c) =>
  StyleSheet.create({
    item: { gap: 2 },
    title: { fontFamily: "Poppins_600SemiBold", fontSize: 15, lineHeight: 22, color: c.textPrimary },
    text: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 20, color: c.textSecondary },
  });
