import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/**
 * Style for the scrolling part of a bottom sheet, so the whole sheet (handle,
 * scrolling content and any footer) fits between the status bar and the
 * phone's own navigation buttons on any screen size.
 *
 * A fixed maxHeight (640) was taller than the room a small Android phone
 * has once the status bar and the navigation bar are taken off: the end
 * of the content sat off-screen, out of reach of scrolling. `reserve` is
 * the height the sheet needs outside the scroll view (its footer buttons).
 * flexShrink lets the scroll view give way if the sheet is still too tall.
 */
export function useSheetScrollStyle(reserve = 96) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // The room left after the status bar, the navigation bar, a gap above the
  // sheet and its drag handle.
  const room = height - insets.top - insets.bottom - 48 - 28;
  return { maxHeight: Math.max(160, Math.round(room - reserve)), flexShrink: 1 };
}

// Room left under the last line of a sheet, so it can be scrolled clear of
// the sheet's end (or its buttons) instead of stopping right against it.
const SHEET_END = 40;

/**
 * Bottom paddings of a sheet, for its scrolling content: `content` when
 * buttons are fixed below it, `end` when it is the last thing in the sheet.
 * `footer` is for the fixed buttons. `end` and `footer` clear the phone's
 * navigation bar.
 */
export function useSheetPadding() {
  const { bottom } = useSafeAreaInsets();
  return {
    content: { paddingBottom: SHEET_END },
    end: { paddingBottom: SHEET_END + bottom },
    footer: { paddingBottom: 16 + bottom },
  };
}
