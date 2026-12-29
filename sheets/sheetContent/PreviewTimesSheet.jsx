import { useState } from "react";
import { StyleSheet, Text } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import DayTimes from "../../components/semester/DayTimes";
import Button from "../../components/ui/Button";
import Sheet from "../../components/ui/Sheet";
import { useThemedStyles } from "../../theme/ThemeScope";
import { timesSummary } from "../../utils/preferredTimes";

/**
 * The chosen times as a week, each with a cross to remove it.
 * Payload: { times, onRemove(time) }; the page keeps the times, unsaved.
 */
export default function PreviewTimesSheet({ sheetId, payload }) {
  const [times, setTimes] = useState(payload?.times ?? []);
  const remove = (time) => {
    setTimes((all) => all.filter((t) => t !== time));
    payload?.onRemove?.(time);
  };
  return (
    <Sheet
      id={sheetId}
      title="Your week"
      subtitle={timesSummary(times) || "No preferred times"}
      footer={<Button label="Done" onPress={() => SheetManager.hide(sheetId)} />}
    >
      {times.length ? <DayTimes times={times} onRemove={remove} /> : <Empty />}
    </Sheet>
  );
}

function Empty() {
  const styles = useThemedStyles(makeStyles);
  return <Text style={styles.empty}>Close this to choose times, or save to let your school place your lessons at any time.</Text>;
}

const makeStyles = (c) =>
  StyleSheet.create({
    empty: { fontFamily: "Poppins_400Regular", fontSize: 14, lineHeight: 21, color: c.textSecondary },
  });
