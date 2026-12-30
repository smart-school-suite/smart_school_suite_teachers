import { useCallback, useSyncExternalStore } from "react";

// The school the teacher is looking at (null: all of them), shared by the
// Schedule and Semester tabs. Kept only while the app is open: a new start
// shows every school, so no lesson is missed because of an old choice.
// It only filters pages; the school the app works in is chosen in Settings.
let scope = { teacherId: null, schoolId: null };
const listeners = new Set();
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const read = () => scope;

/** [schoolId, setSchoolId] of the signed-in teacher. */
export function useSchoolScope(teacherId) {
  const current = useSyncExternalStore(subscribe, read, read);
  const setSchoolId = useCallback(
    (schoolId) => {
      scope = { teacherId, schoolId };
      listeners.forEach((listener) => listener());
    },
    [teacherId],
  );
  return [current.teacherId === teacherId ? current.schoolId : null, setSchoolId];
}
