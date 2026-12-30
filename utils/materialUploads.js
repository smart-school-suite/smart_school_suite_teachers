// The uploads of course materials, apart from any screen: they go on while
// the teacher uses the rest of the app. No imports, so the tests run it as it is.
//
// An upload is: preparing (asking the API where to send) → uploading (the file
// goes to storage) → verifying (the API checks what arrived) → completed, or
// failed. It only counts as completed once the API has said so.
//
// See docs/course-materials.md in the API for the other side.

const codeOf = (error) => error?.response?.data?.message;
const statusOf = (error) => error?.response?.status;

/** An error whose text can be shown. */
const failure = (message) => Object.assign(new Error(message), { shown: true });

/**
 * @param api   { start(upload) , complete(id), cancel(id) }: each gives the API's data
 * @param send  (file, target, { signal, onProgress(0..1) }) => HTTP status
 * @param newId () => a UUID
 * @param messageOf (error) => the text to show
 * @param discard (file) => deletes the phone's temporary copy
 * @param onCompleted (upload, material)
 */
export function createUploads({ api, send, newId, messageOf, discard = () => {}, onCompleted = () => {}, wait = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  let uploads = [];
  const running = new Map(); // key -> AbortController
  const listeners = new Set();

  const publish = (next) => {
    uploads = next;
    listeners.forEach((listener) => listener());
  };
  const find = (key) => uploads.find((u) => u.key === key);
  const update = (key, change) => publish(uploads.map((u) => (u.key === key ? { ...u, ...change } : u)));
  const remove = (key) => publish(uploads.filter((u) => u.key !== key));

  const finish = (key, material) => {
    const upload = find(key);
    update(key, { status: "completed", progress: 1, material });
    discard(upload.file);
    onCompleted(upload, material);
  };

  // A check can be slow, or its answer lost on the way: asking again is safe,
  // the API makes one material however often it is asked.
  const complete = async (id, signal) => {
    for (let attempt = 1; ; attempt++) {
      try {
        return await api.complete(id);
      } catch (error) {
        const again = codeOf(error) === "UPLOAD_BEING_CHECKED" || !error.response || statusOf(error) === 503;
        if (!again || attempt === 5 || signal.aborted) throw error;
        await wait(1500 * attempt);
      }
    }
  };

  const run = async (key, signal) => {
    // Sending again after a refusal by storage (the link ran out) or because
    // nothing arrived, and starting over when the API closed the upload: once each.
    let resent = false;
    let renewed = false;
    for (;;) {
      const upload = find(key);
      try {
        if (!upload.sent) {
          update(key, { status: "preparing", progress: 0 });
          const started = await api.start(upload);
          if (signal.aborted) return void api.cancel(started.id).catch(() => {});
          update(key, { id: started.id });
          if (started.material) return finish(key, started.material);

          update(key, { status: "uploading" });
          const onProgress = (part) => {
            // Whole percents, so the screen isn't drawn for every packet.
            const progress = Math.min(1, Math.floor(part * 100) / 100);
            const now = find(key);
            if (!signal.aborted && now?.status === "uploading" && progress > now.progress) update(key, { progress });
          };
          const status = await send(upload.file, started.target, { signal, onProgress });
          if (signal.aborted) return;
          if (status === 403 && !resent) {
            resent = true;
            continue;
          }
          if (status < 200 || status > 299) throw failure("The file could not be sent. Please try again.");
          update(key, { sent: true });
        }

        update(key, { status: "verifying", progress: 1 });
        const material = await complete(find(key).id, signal);
        if (signal.aborted) return;
        return finish(key, material);
      } catch (error) {
        if (signal.aborted) return;
        const code = codeOf(error);
        if (code === "FILE_NOT_RECEIVED") {
          update(key, { sent: false });
          if (!resent) {
            resent = true;
            continue;
          }
        }
        if (code === "UPLOAD_CLOSED") {
          update(key, { clientId: newId(), id: null, sent: false });
          if (!renewed) {
            renewed = true;
            continue;
          }
        }
        // The API refused the file, or the teacher lost the course: again would end the same.
        const final = [403, 404, 422].includes(statusOf(error));
        return update(key, { status: "failed", canRetry: !final, error: error.shown ? error.message : messageOf(error) });
      }
    }
  };

  const go = (key) => {
    const controller = new AbortController();
    running.set(key, controller);
    return run(key, controller.signal).finally(() => {
      if (running.get(key) === controller) running.delete(key);
    });
  };

  return {
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    all: () => uploads,

    /** { courseId, file, title, description, publish } */
    add: (details) => {
      const key = newId();
      publish([{ ...details, key, clientId: newId(), id: null, sent: false, status: "preparing", progress: 0 }, ...uploads]);
      return go(key);
    },

    retry: (key) => (find(key)?.status === "failed" && !running.has(key) ? go(key) : undefined),

    /** Stops an upload, or puts away a failed or finished one. Not while the API checks it. */
    dismiss: (key) => {
      const upload = find(key);
      if (!upload || upload.status === "verifying") return;
      running.get(key)?.abort();
      remove(key);
      if (upload.status === "completed") return;
      discard(upload.file);
      // Only to tidy up sooner: the API forgets unfinished uploads by itself.
      if (upload.id) api.cancel(upload.id).catch(() => {});
    },

    /** Signing out: nothing may go on in the teacher's name. */
    clear: () => {
      running.forEach((controller) => controller.abort());
      uploads.filter((u) => u.status !== "completed").forEach((u) => discard(u.file));
      publish([]);
    },
  };
}
