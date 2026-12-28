import { registerSheet } from "react-native-actions-sheet";
import AnnouncementSheet from "./sheetContent/AnnouncementSheet";
import ClearCacheSheet from "./sheetContent/ClearCacheSheet";
import CourseSheet from "./sheetContent/CourseSheet";
import DarkModeSheet from "./sheetContent/DarkModeSheet";
import ExamActionSheet from "./sheetContent/ExamActionSheet";
import ExamSheet from "./sheetContent/ExamSheet";
import LectureSheet from "./sheetContent/LectureSheet";
import LogoutSheet from "./sheetContent/LogoutSheet";

registerSheet("logout-sheet", LogoutSheet);
registerSheet("dark-mode-sheet", DarkModeSheet);
registerSheet("clear-cache-sheet", ClearCacheSheet);
registerSheet("announcement-sheet", AnnouncementSheet);
registerSheet("lecture-sheet", LectureSheet);
registerSheet("course-sheet", CourseSheet);
registerSheet("exam-sheet", ExamSheet);
registerSheet("exam-action-sheet", ExamActionSheet);
