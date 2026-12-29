export function formatDate(dateString, showWeekday = false) {
  if (!dateString || typeof dateString !== 'string') {
    return '-';
  }

  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(dateString);
  const date = isDateOnly
    ? new Date(`${dateString}T00:00:00Z`)
    : new Date(dateString);

  if (isNaN(date.getTime())) {
    return '-';
  }

  let formatterOptions = {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  };

  if (showWeekday) {
    formatterOptions.weekday = 'short';
  }
  // A plain date is stored at UTC midnight: format it in UTC so it does not
  // shift to the previous day west of Greenwich.
  if (isDateOnly) {
    formatterOptions.timeZone = 'UTC';
  }

  const formatter = new Intl.DateTimeFormat('en-GB', formatterOptions);

  return formatter.format(date);
}

export const getTimeLeftToStart = (startDate) => {
  const now = new Date().getTime();
  const start = new Date(startDate).getTime();

  if (isNaN(start) || now >= start) return "Started";

  const diffMs = start - now;
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (days > 0) return `${days} ${days === 1 ? "day" : "days"} left`;

  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  if (hours > 0) return `${hours} ${hours === 1 ? "hour" : "hours"} left`;

  const minutes = Math.floor(diffMs / (1000 * 60));
  if (minutes > 0) return `${minutes} ${minutes === 1 ? "minute" : "minutes"} left`;

  return "Starting now";
};
