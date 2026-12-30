import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { getMarks, saveMarks } from "../../../services/exam";
import { markText, rowsToSave } from "../../../utils/examMarks";
import { getApiErrorMessage } from "../../../utils/safe";

const keyOf = (teacherId, examId, courseId) => ["exam-marks", teacherId, examId, courseId];

/** The mark sheet, read again each time the page opens: the school may have changed marks too. */
export const useMarks = (teacherId, examId, courseId) =>
  useQuery({
    queryKey: keyOf(teacherId, examId, courseId),
    queryFn: () => getMarks(examId, courseId),
    enabled: !!teacherId && !!examId && !!courseId,
    staleTime: 0,
    refetchOnMount: "always",
  });

// Long enough not to save half a number while it is being typed.
const IDLE_MS = 2000;
const RETRY_MS = 8000;

/**
 * Keeps what is typed in the sheet and saves it by itself: when the teacher
 * moves on from a box, pauses, or leaves the app. One request at a time.
 * Without a connection it keeps trying, and nothing typed is lost.
 *
 * `typed`: { [candidate_id]: text } not saved yet; `refused`: why the school's
 * server did not accept a student's mark; `status`: "idle", "saving", "saved"
 * or "failed" (`problem` says why).
 */
export function useMarkEntry(teacherId, examId, courseId, sheet) {
  const queryClient = useQueryClient();
  const [typed, setTyped] = useState({});
  const [refused, setRefused] = useState({});
  const [status, setStatus] = useState("idle");
  const [problem, setProblem] = useState(null);
  const now = useRef({ sheet, typed, refused });
  const running = useRef(null);
  const timer = useRef(null);
  const saved = useRef(false);

  useEffect(() => {
    now.current.sheet = sheet;
  }, [sheet]);

  const put = useCallback((key, set, value) => {
    now.current[key] = value;
    set(value);
  }, []);

  const send = useCallback(
    async (rows) => {
      const response = await saveMarks(examId, courseId, rows);
      const key = keyOf(teacherId, examId, courseId);
      // An answer still on its way was read before this save.
      await queryClient.cancelQueries({ queryKey: key });
      queryClient.setQueryData(key, response);
      now.current.sheet = response.data;
      saved.current = true;
    },
    [courseId, examId, queryClient, teacherId],
  );

  /** Saves what is left to save. True when nothing is. */
  const flush = useCallback(() => {
    clearTimeout(timer.current);
    if (running.current) return running.current;
    const work = async () => {
      for (;;) {
        const { sheet: at, typed: texts, refused: no } = now.current;
        const rows = rowsToSave(at, texts, no);
        if (!rows.length) {
          setStatus(saved.current ? "saved" : "idle");
          setProblem(null);
          return true;
        }
        setStatus("saving");
        try {
          try {
            await send(rows);
          } catch (error) {
            const code = error?.response?.status;
            if (![404, 409, 422].includes(code)) throw error;
            // One mark was not accepted: save the others, and say which.
            for (const row of rows) {
              try {
                await send([row]);
              } catch (one) {
                if (![404, 409, 422].includes(one?.response?.status)) throw one;
                put("refused", setRefused, {
                  ...now.current.refused,
                  [row.candidate_id]: getApiErrorMessage(one, "This mark was not accepted."),
                });
              }
            }
          }
        } catch (error) {
          setStatus("failed");
          setProblem(getApiErrorMessage(error, "Your marks could not be saved."));
          // A refusal stays one; a lost connection comes back.
          const code = error?.response?.status;
          if (!code || code >= 500) timer.current = setTimeout(() => retry.current?.(), RETRY_MS);
          return false;
        }
        // Boxes that still say just what was saved follow the sheet again; one
        // left at "12." stays, as more may follow.
        const kept = { ...now.current.typed };
        for (const { candidate_id: id, mark } of rows) {
          if (kept[id] === markText(mark) && !now.current.refused[id]) delete kept[id];
        }
        put("typed", setTyped, kept);
      }
    };
    running.current = work().finally(() => {
      running.current = null;
    });
    return running.current;
  }, [put, send]);
  const retry = useRef(flush);
  useEffect(() => {
    retry.current = flush;
  }, [flush]);

  const type = useCallback(
    (id, value) => {
      put("typed", setTyped, { ...now.current.typed, [id]: value });
      if (now.current.refused[id]) {
        const rest = { ...now.current.refused };
        delete rest[id];
        put("refused", setRefused, rest);
      }
      clearTimeout(timer.current);
      timer.current = setTimeout(() => retry.current?.(), IDLE_MS);
    },
    [put],
  );

  useEffect(() => {
    const app = AppState.addEventListener("change", (state) => {
      if (state !== "active") retry.current?.();
    });
    return () => {
      app.remove();
      clearTimeout(timer.current);
      // The Exams page shows how many are marked.
      if (saved.current) queryClient.invalidateQueries({ queryKey: ["exams", "teacher", teacherId] });
    };
  }, [queryClient, teacherId]);

  return { typed, refused, status, problem, type, flush, unsaved: rowsToSave(sheet, typed, refused).length };
}
