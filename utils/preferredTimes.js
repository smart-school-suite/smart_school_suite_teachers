// When a teacher prefers to teach in a semester. The API keeps times
// ({ day: "monday", start_time: "08:00", end_time: "10:00" }); the grid ticks
// cells, one per day and teaching period, in a Set of "monday|0".
// Plain functions with no imports, so they can be tested in Node.

export const WEEKDAYS = ["monday", "tuesday", "wednesday", "thursday", "friday"];
const DAYS = [...WEEKDAYS, "saturday", "sunday"];
const NOON = 720;

const list = (v) => (Array.isArray(v) ? v : []);

export const toMinutes = (time) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(time ?? ""));
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};

const span = (t) => [toMinutes(t?.start_time), toMinutes(t?.end_time)];
const length = (t) => {
  const [start, end] = span(t);
  return start === null || end === null ? 0 : Math.max(0, end - start);
};

export const cellKey = (day, index) => `${day}|${index}`;
export const dayLabel = (day) => String(day).charAt(0).toUpperCase() + String(day).slice(1);

/** "08:00" -> { time: "8:00", period: "AM" } */
export const clock = (time) => {
  const mins = toMinutes(time) ?? 0;
  const h = Math.floor(mins / 60);
  return { time: `${h % 12 || 12}:${String(mins % 60).padStart(2, "0")}`, period: h < 12 ? "AM" : "PM" };
};

/** "8:00 – 10:00 AM", or "11:00 AM – 1:00 PM" when it crosses noon. */
export const rangeLabel = (t) => {
  const from = clock(t.start_time);
  const to = clock(t.end_time);
  return `${from.time}${from.period === to.period ? "" : ` ${from.period}`} – ${to.time} ${to.period}`;
};

/** 60 -> "1h", 90 -> "1h 30m" */
export const hoursLabel = (minutes) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h ? `${h}h` : null, m ? `${m}m` : null].filter(Boolean).join(" ") || "0h";
};

/** The cells that lie in one of the teacher's lessons: they can't be chosen. */
export function busyCells(busy, periods) {
  const cells = new Set();
  for (const lesson of list(busy)) {
    const [from, to] = span(lesson);
    list(periods).forEach((p, i) => {
      const [start, end] = span(p);
      if (start < to && end > from) cells.add(cellKey(lesson.day, i));
    });
  }
  return cells;
}

/** The periods that lie wholly inside `times`, leaving out `busy` cells. */
export function cellsFrom(times, periods, busy = new Set()) {
  const cells = new Set();
  for (const time of list(times)) {
    const [from, to] = span(time);
    list(periods).forEach((p, i) => {
      const [start, end] = span(p);
      const key = cellKey(time.day, i);
      if (start >= from && end <= to && !busy.has(key)) cells.add(key);
    });
  }
  return cells;
}

/** The ticked cells as times, in week order; periods that follow each other become one time. */
export function timesFrom(cells, periods) {
  const times = [];
  for (const day of DAYS) {
    let open = null;
    list(periods).forEach((p, i) => {
      if (!cells.has(cellKey(day, i))) {
        open = null;
      } else if (open && open.end_time === p.start_time) {
        open.end_time = p.end_time;
      } else {
        open = { day, start_time: p.start_time, end_time: p.end_time };
        times.push(open);
      }
    });
  }
  return times;
}

/** Ticks every one of `keys`, or unticks them when they are all ticked already. Busy ones stay out. */
export function toggleCells(cells, keys, busy = new Set()) {
  const free = keys.filter((k) => !busy.has(k));
  const next = new Set(cells);
  const all = free.length > 0 && free.every((k) => cells.has(k));
  free.forEach((k) => (all ? next.delete(k) : next.add(k)));
  return next;
}

/** `cells` without those inside one time (removing it from the preview). */
export function withoutTime(cells, time, periods) {
  const gone = cellsFrom([time], periods);
  return new Set([...cells].filter((k) => !gone.has(k)));
}

/** Quick picks: the cells of the working week before or after noon. */
export const halfDayCells = (half, days, periods) =>
  WEEKDAYS.filter((d) => list(days).includes(d)).flatMap((day) =>
    list(periods).flatMap((p, i) => {
      const [start, end] = span(p);
      return (half === "morning" ? end <= NOON : start >= NOON) ? [cellKey(day, i)] : [];
    }),
  );

export const sameCells = (a, b) => a.size === b.size && [...a].every((k) => b.has(k));
export const minutesOf = (times) => list(times).reduce((sum, t) => sum + length(t), 0);

/** Times by day, in week order: [{ day, minutes, times }]. */
export const timesByDay = (times) =>
  DAYS.map((day) => {
    const own = list(times).filter((t) => t.day === day);
    return { day, times: own, minutes: minutesOf(own) };
  }).filter((d) => d.times.length);

/** "Mon, Wed, Fri · 12h a week", or "" for none. */
export const timesSummary = (times) => {
  const days = timesByDay(times);
  if (!days.length) return "";
  const names = days.length === 7 ? "Every day" : days.map((d) => dayLabel(d.day).slice(0, 3)).join(", ");
  return `${names} · ${hoursLabel(minutesOf(times))} a week`;
};
