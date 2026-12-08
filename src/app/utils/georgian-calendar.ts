import { provideBrnCalendarI18n } from '@spartan-ng/brain/calendar';

export const GEORGIAN_MONTHS: [
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
] = [
  'იანვარი',
  'თებერვალი',
  'მარტი',
  'აპრილი',
  'მაისი',
  'ივნისი',
  'ივლისი',
  'აგვისტო',
  'სექტემბერი',
  'ოქტომბერი',
  'ნოემბერი',
  'დეკემბერი',
];

export const GEORGIAN_WEEKDAYS = ['კვ', 'ორ', 'სა', 'ოთ', 'ხუ', 'პა', 'შა'];

export const provideGeorgianCalendar = () =>
  provideBrnCalendarI18n({
    months: () => GEORGIAN_MONTHS,
    formatMonth: (month) => GEORGIAN_MONTHS[month],
    formatHeader: (month, year) => `${GEORGIAN_MONTHS[month]} ${year}`,
    formatWeekdayName: (index) => GEORGIAN_WEEKDAYS[index],
    labelWeekday: (index) => GEORGIAN_WEEKDAYS[index],
    labelPrevious: () => 'წინა თვე',
    labelNext: () => 'შემდეგი თვე',
    firstDayOfWeek: () => 1,
  });

export const formatShortGeorgianDate = (date: Date): string =>
  `${date.getDate()} ${GEORGIAN_MONTHS[date.getMonth()].slice(0, 3)}`;
