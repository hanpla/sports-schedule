export const KST_TIME_ZONE = "Asia/Seoul";

const WEEKDAY_LABELS = ["일", "월", "화", "수", "목", "금", "토"] as const;

export type KstWeekdayLabel = (typeof WEEKDAY_LABELS)[number];

type KstDateTimeParts = {
  year: number;
  month: number;
  day: number;
  hour: string;
  minute: string;
};

const kstFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: KST_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const DATE_STRING_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

const toDateInstance = (date: Date | string): Date => {
  const parsed = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(parsed.getTime())) {
    throw new Error("Invalid date value provided");
  }
  return parsed;
};

const getKstParts = (date: Date): KstDateTimeParts => {
  const parts = kstFormatter.formatToParts(date);
  const lookup = new Map<string, string>();
  for (const part of parts) {
    if (part.type !== "literal") {
      lookup.set(part.type, part.value);
    }
  }

  const year = Number(lookup.get("year"));
  const month = Number(lookup.get("month"));
  const day = Number(lookup.get("day"));
  const hour = lookup.get("hour") ?? "00";
  const minute = lookup.get("minute") ?? "00";

  return { year, month, day, hour, minute };
};

const parseDateParts = (dateStr: string): { year: number; month: number; day: number } => {
  const match = DATE_STRING_REGEX.exec(dateStr);
  if (!match) {
    throw new Error(`Invalid YYYY-MM-DD date string: ${dateStr}`);
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const utcDate = new Date(Date.UTC(year, month - 1, day));
  if (
    utcDate.getUTCFullYear() !== year ||
    utcDate.getUTCMonth() !== month - 1 ||
    utcDate.getUTCDate() !== day
  ) {
    throw new Error(`Invalid calendar date: ${dateStr}`);
  }

  return { year, month, day };
};

const pad2 = (value: number): string => String(value).padStart(2, "0");

export const isValidDateString = (value: string): boolean => {
  const match = DATE_STRING_REGEX.exec(value);
  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const utcDate = new Date(Date.UTC(year, month - 1, day));
  return (
    utcDate.getUTCFullYear() === year &&
    utcDate.getUTCMonth() === month - 1 &&
    utcDate.getUTCDate() === day
  );
};

export const getKstDateString = (date: Date = new Date()): string => {
  const { year, month, day } = getKstParts(date);
  return `${String(year).padStart(4, "0")}-${pad2(month)}-${pad2(day)}`;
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
  return `${String(shifted.getUTCFullYear()).padStart(4, "0")}-${pad2(shifted.getUTCMonth() + 1)}-${pad2(shifted.getUTCDate())}`;
};

export const getKstWeekDates = (baseDate: Date = new Date()): string[] => {
  const start = getKstDateString(baseDate);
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
  const { year, month, day } = parseDateParts(dateStr);
  const dayIndex = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  const label = WEEKDAY_LABELS[dayIndex];
  if (!label) {
    throw new Error(`Unexpected weekday index: ${dayIndex}`);
  }
  return label;
};

export const formatKoreanDateLabel = (dateStr: string): string => {
  const { month, day } = parseDateParts(dateStr);
  const weekday = getKstWeekdayLabel(dateStr);
  return `${pad2(month)}월 ${pad2(day)}일 (${weekday})`;
};

export const formatKstUpdatedTime = (date: Date | string): string => {
  return `${getKstTimeString(date)} KST`;
};
