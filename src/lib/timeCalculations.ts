/** Converts HH:mm to minutes from midnight. Invalid or empty values return null. */
export const timeToMinutes = (value?: string | null): number | null => {
  if (!value || !/^\d{2}:\d{2}$/.test(value)) return null;
  const [hours, minutes] = value.split(":").map(Number);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
};

/** Returns duration in minutes, treating an end before start as crossing midnight. */
export const durationMinutes = (start?: string | null, end?: string | null): number | null => {
  const startMinutes = timeToMinutes(start);
  const endMinutes = timeToMinutes(end);
  if (startMinutes === null || endMinutes === null) return null;
  const duration = endMinutes >= startMinutes ? endMinutes - startMinutes : (24 * 60 - startMinutes) + endMinutes;
  return duration === 0 ? 24 * 60 : duration;
};

export const durationHours = (start?: string | null, end?: string | null): number | null => {
  const minutes = durationMinutes(start, end);
  return minutes === null ? null : Number((minutes / 60).toFixed(2));
};

export const offDurationHours = (start?: string | null, end?: string | null): number | null => {
  const onHours = durationHours(start, end);
  return onHours === null ? null : Number((24 - onHours).toFixed(2));
};

export const formatDurationHours = (hours: number | null | undefined): string =>
  hours === null || hours === undefined ? "غير مكتمل" : `${hours.toLocaleString("ar-EG", { maximumFractionDigits: 2 })} ساعة`;
