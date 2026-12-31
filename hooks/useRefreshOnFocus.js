import { useFocusEffect } from "expo-router";
import { useCallback, useRef } from "react";

/**
 * Reads a page's data again each time the teacher comes back to it. Tabs stay
 * loaded in the background, so they would otherwise keep showing what was
 * true when they were first opened. The first visit loads by itself.
 */
export function useRefreshOnFocus(refetch) {
  const latest = useRef(refetch);
  latest.current = refetch;
  const visited = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (visited.current) latest.current();
      visited.current = true;
    }, []),
  );
}
