export const KST_TIME_ZONE = "Asia/Seoul";

export const KST_WEEKDAY_LABELS = ["일", "월", "화", "수", "목", "금", "토"] as const;

export type KstWeekdayLabel = (typeof KST_WEEKDAY_LABELS)[number];

type DateParts = {
  year: number;
  month: number;
  day: number;
};

type KstDateTimeParts = DateParts & {
  hour: string;
  minute: string;
};

const DATE_STRING_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;
const KST_OFFSET_MS = 9 * 60 * 60 * 1_000;

const pad2 = (value: number): string => String(value).padStart(2, "0");

const formatDateParts = (year: number, month: number, day: number): string =>
  `${String(year).padStart(4, "0")}-${pad2(month)}-${pad2(day)}`;

const toDateInstance = (date: Date | string): Date => {
  const parsed = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(parsed.getTime())) {
    throw new Error("Invalid date value provided");
  }
  return parsed;
};

const getKstParts = (date: Date): KstDateTimeParts => {
  if (Number.isNaN(date.getTime())) {
    throw new Error("Invalid date value provided");
  }
  const kst = new Date(date.getTime() + KST_OFFSET_MS);
  return {
    year: kst.getUTCFullYear(),
    month: kst.getUTCMonth() + 1,
    day: kst.getUTCDate(),
    hour: pad2(kst.getUTCHours()),
    minute: pad2(kst.getUTCMinutes()),
  };
};

const tryParseDateParts = (value: string): DateParts | null => {
  const match = DATE_STRING_REGEX.exec(value);
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const utcDate = new Date(Date.UTC(year, month - 1, day));
  if (
    utcDate.getUTCFullYear() !== year ||
    utcDate.getUTCMonth() !== month - 1 ||
    utcDate.getUTCDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
};

const parseDateParts = (dateStr: string): DateParts => {
  const parts = tryParseDateParts(dateStr);
  if (!parts) {
    throw new Error(`Invalid YYYY-MM-DD date string: ${dateStr}`);
  }
  return parts;
};

const getWeekdayLabelFromParts = ({ year, month, day }: DateParts): KstWeekdayLabel => {
  const dayIndex = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  const label = KST_WEEKDAY_LABELS[dayIndex];
  if (!label) {
    throw new Error(`Unexpected weekday index: ${dayIndex}`);
  }
  return label;
};

export const isValidDateString = (value: string): boolean => tryParseDateParts(value) !== null;

export const getKstDateString = (date: Date = new Date()): string => {
  const { year, month, day } = getKstParts(date);
  return formatDateParts(year, month, day);
};

export const getKstMonthString = (date: Date = new Date()): string => {
  const { year, month } = getKstParts(date);
  return formatKstMonthString(year, month);
};

export const getKstTimeString = (date: Date | string): string => {
  const { hour, minute } = getKstParts(toDateInstance(date));
  return `${hour}:${minute}`;
};

export const getKstYearMonth = (date: Date = new Date()): { year: number; month: number } => {
  const { year, month } = getKstParts(date);
  return { year, month };
};

export const addDaysKst = (dateStr: string, days: number): string => {
  const { year, month, day } = parseDateParts(dateStr);
  const shifted = new Date(Date.UTC(year, month - 1, day) + days * MS_PER_DAY);
  return formatDateParts(
    shifted.getUTCFullYear(),
    shifted.getUTCMonth() + 1,
    shifted.getUTCDate(),
  );
};

export const getKstWeekdayIndex = (dateStr: string): number => {
  const { year, month, day } = parseDateParts(dateStr);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
};

export const getKstSundayWeekDates = (dateStr: string): string[] => {
  const sunday = addDaysKst(dateStr, -getKstWeekdayIndex(dateStr));
  return Array.from({ length: 7 }, (_, index) => addDaysKst(sunday, index));
};

export const getKstWeekDates = (baseDate: Date = new Date()): string[] => {
  const start = addDaysKst(getKstDateString(baseDate), -1);
  return Array.from({ length: 7 }, (_, index) => addDaysKst(start, index));
};

export const getDaysInMonth = (year: number, month: number): number => {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
};

export const formatKstMonthString = (year: number, month: number): string => {
  return `${String(year).padStart(4, "0")}-${pad2(month)}`;
};

export const shiftYearMonth = (
  year: number,
  month: number,
  deltaMonths: number,
): { year: number; month: number } => {
  const zeroIndexedTotal = year * 12 + (month - 1) + deltaMonths;
  const nextYear = Math.floor(zeroIndexedTotal / 12);
  const nextMonth = (((zeroIndexedTotal % 12) + 12) % 12) + 1;
  return { year: nextYear, month: nextMonth };
};

export const getKstWeekdayLabel = (dateStr: string): KstWeekdayLabel => {
  return getWeekdayLabelFromParts(parseDateParts(dateStr));
};

export const formatKoreanDateLabel = (dateStr: string): string => {
  const parts = parseDateParts(dateStr);
  const weekday = getWeekdayLabelFromParts(parts);
  return `${pad2(parts.month)}월 ${pad2(parts.day)}일 (${weekday})`;
};

export const formatKstUpdatedTime = (date: Date | string): string => {
  return `${getKstTimeString(date)} KST`;
};
