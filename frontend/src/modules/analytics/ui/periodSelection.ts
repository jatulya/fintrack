import { parseSpentAt, toDateInputValue, toMonthInputValue } from '../../../common/utils/dates';

export type PeriodPreset = 'weekly' | 'monthly' | 'yearly' | 'custom';

export interface DateRange {
  start: Date;
  end: Date;
}

export interface PeriodSelection {
  preset: PeriodPreset;
  /** YYYY-MM for monthly (`type="month"`) */
  monthValue: string;
  /** Selected calendar year for yearly */
  yearValue: number;
  /** 0 = current week, negative = past weeks */
  weekOffset: number;
  customStart: string;
  customEnd: string;
}

export function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

/** Monday start of the week containing `date`. */
function startOfWeek(date: Date): Date {
  const d = startOfDay(date);
  const day = d.getDay(); // 0 Sun … 6 Sat
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function clampRangeToToday(range: DateRange, now = new Date()): DateRange {
  const todayEnd = endOfDay(now);
  const todayStart = startOfDay(now);
  let { start, end } = range;

  if (end > todayEnd) end = todayEnd;
  if (start > todayEnd) {
    start = todayStart;
    end = todayEnd;
  }
  if (start > end) start = startOfDay(end);
  return { start, end };
}

export function createDefaultPeriodSelection(now = new Date()): PeriodSelection {
  return {
    preset: 'monthly',
    monthValue: toMonthInputValue(now),
    yearValue: now.getFullYear(),
    weekOffset: 0,
    customStart: toDateInputValue(new Date(now.getFullYear(), now.getMonth(), 1)),
    customEnd: toDateInputValue(now),
  };
}

export function resolvePeriodRange(selection: PeriodSelection, now = new Date()): DateRange {
  const { preset, monthValue, yearValue, weekOffset, customStart, customEnd } = selection;

  let range: DateRange;

  if (preset === 'weekly') {
    const currentWeekStart = startOfWeek(now);
    const weekStart = addDays(currentWeekStart, weekOffset * 7);
    const weekEnd = endOfDay(addDays(weekStart, 6));
    range = { start: weekStart, end: weekEnd };
  } else if (preset === 'yearly') {
    const year = yearValue;
    range = {
      start: startOfDay(new Date(year, 0, 1)),
      end: endOfDay(new Date(year, 11, 31)),
    };
  } else if (preset === 'custom') {
    const today = toDateInputValue(now);
    const startStr = customStart || today;
    const endStr = customEnd || today;
    const start = startOfDay(parseSpentAt(startStr));
    const end = endOfDay(parseSpentAt(endStr));
    range = start <= end ? { start, end } : { start: end, end: start };
  } else {
    // monthly
    const [yStr, mStr] = (monthValue || toMonthInputValue(now)).split('-');
    const year = Number(yStr);
    const monthIndex = Number(mStr) - 1;
    range = {
      start: startOfDay(new Date(year, monthIndex, 1)),
      end: endOfDay(new Date(year, monthIndex + 1, 0)),
    };
  }

  return clampRangeToToday(range, now);
}

export function canGoToNextWeek(weekOffset: number): boolean {
  return weekOffset < 0;
}

export function isCurrentWeek(weekOffset: number): boolean {
  return weekOffset === 0;
}

function ordinal(n: number): string {
  const v = n % 100;
  if (v >= 11 && v <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

function formatDayOrdinal(date: Date): string {
  return ordinal(date.getDate());
}

export function formatPeriodDisplayLabel(
  selection: PeriodSelection,
  range: DateRange,
  now = new Date(),
): string {
  const { preset, customStart, customEnd } = selection;

  if (preset === 'monthly') {
    return range.start.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  }

  if (preset === 'yearly') {
    return String(selection.yearValue);
  }

  if (preset === 'custom') {
    const from = customStart || toDateInputValue(range.start);
    const to = customEnd || toDateInputValue(range.end);
    return `Custom - ${from} to ${to}`;
  }

  // weekly: show nominal week window, but clamp display end to today if future
  const weekStart = startOfDay(range.start);
  const nominalEnd = addDays(weekStart, 6);
  const displayEnd = nominalEnd > startOfDay(now) ? startOfDay(now) : nominalEnd;
  return `Weekly ${formatDayOrdinal(weekStart)} - ${formatDayOrdinal(displayEnd)}`;
}

export function maxMonthInputValue(now = new Date()): string {
  return toMonthInputValue(now);
}

export function maxYearValue(now = new Date()): number {
  return now.getFullYear();
}

export function shiftPeriodSelection(selection: PeriodSelection, stepsBack: number): PeriodSelection {
  if (selection.preset === 'monthly') {
    const [yStr, mStr] = selection.monthValue.split('-');
    const date = new Date(Number(yStr), Number(mStr) - 1 - stepsBack, 1);
    return { ...selection, monthValue: toMonthInputValue(date) };
  }
  if (selection.preset === 'weekly') {
    return { ...selection, weekOffset: selection.weekOffset - stepsBack };
  }
  if (selection.preset === 'yearly') {
    return { ...selection, yearValue: selection.yearValue - stepsBack };
  }

  const range = resolvePeriodRange(selection);
  const msPerDay = 24 * 60 * 60 * 1000;
  const spanDays =
    Math.ceil((range.end.getTime() - range.start.getTime()) / msPerDay) + 1;
  const priorEnd = addDays(range.start, -1 - (stepsBack - 1) * spanDays);
  const priorStart = addDays(priorEnd, -(spanDays - 1));
  return {
    ...selection,
    customStart: toDateInputValue(priorStart),
    customEnd: toDateInputValue(priorEnd),
  };
}
