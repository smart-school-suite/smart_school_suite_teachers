import { SheetManager } from "react-native-actions-sheet";
import Button from "../../components/ui/Button";
import Sheet from "../../components/ui/Sheet";

/** Asks before leaving with unsaved changes. Payload: { onDiscard, message }. */
export default function DiscardTimesSheet({ sheetId, payload }) {
  const close = () => SheetManager.hide(sheetId);
  const discard = async () => {
    await close();
    payload?.onDiscard?.();
  };
  return (
    <Sheet
      id={sheetId}
      title="Leave without saving?"
      subtitle={payload?.message ?? "The changes to your preferred times will be lost."}
      footer={
        <>
          <Button label="Keep editing" onPress={close} />
          <Button kind="danger" label="Leave without saving" onPress={discard} />
        </>
      }
    />
  );
}
