import { SheetManager } from "react-native-actions-sheet";
import { ChoiceGroup } from "../../components/ui/ChoiceGroup";
import Sheet from "../../components/ui/Sheet";

/**
 * Choose one of a list, such as the school or class to show.
 * Payload: { title, subtitle, groups: [{ title, options: [{ id, name, hint }] }],
 * value, onChange(id) }. A group's title is optional.
 */
export default function ChoiceSheet({ sheetId, payload }) {
  const { title, subtitle, groups = [], value = null, onChange } = payload ?? {};
  const pick = (id) => {
    onChange?.(id);
    SheetManager.hide(sheetId);
  };
  return (
    <Sheet id={sheetId} title={title} subtitle={subtitle}>
      {groups.map((group, i) => (
        <ChoiceGroup key={group.title ?? i} {...group} value={value} onPick={pick} />
      ))}
    </Sheet>
  );
}
