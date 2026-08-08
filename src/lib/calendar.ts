export interface TimeSlot {
  start: Date;
  end: Date;
}

/** Generates bookable 30-minute slots, 9am-5pm, for the next `days` weekdays. */
export function generateUpcomingSlots(days = 6): { date: Date; slots: TimeSlot[] }[] {
  const result: { date: Date; slots: TimeSlot[] }[] = [];
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  cursor.setDate(cursor.getDate() + 1);

  let added = 0;
  let guard = 0;
  while (added < days && guard < 30) {
    guard++;
    const day = cursor.getDay();
    if (day !== 0 && day !== 6) {
      const slots: TimeSlot[] = [];
      for (let hour = 9; hour < 17; hour++) {
        for (const minute of [0, 30]) {
          const start = new Date(cursor);
          start.setHours(hour, minute, 0, 0);
          const end = new Date(start.getTime() + 30 * 60 * 1000);
          slots.push({ start, end });
        }
      }
      result.push({ date: new Date(cursor), slots });
      added++;
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return result;
}
