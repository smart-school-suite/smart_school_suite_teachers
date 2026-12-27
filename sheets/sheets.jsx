import { registerSheet } from "react-native-actions-sheet";
import ClearCacheSheet from "./sheetContent/ClearCacheSheet";
import DarkModeSheet from "./sheetContent/DarkModeSheet";
import LogoutSheet from "./sheetContent/LogoutSheet";

registerSheet("logout-sheet", LogoutSheet);
registerSheet("dark-mode-sheet", DarkModeSheet);
registerSheet("clear-cache-sheet", ClearCacheSheet);
