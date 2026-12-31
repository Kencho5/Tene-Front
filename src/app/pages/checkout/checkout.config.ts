import { ComboboxItems } from '@core/interfaces/combobox.interface';

export type DeliveryTime = 'same_day' | 'next_day';

export const DELIVERY_PRICES = {
  expressCentral: 15,
  expressOuter: 25,
  nextDay: 6,
  outsideTbilisi: 6,
  highMountain: 13.5,
} as const;

export const DELIVERY_DURATIONS = {
  tbilisi: '1-2 სამუშაო დღე',
  outsideTbilisi: '2-3 სამუშაო დღე',
  highMountain: '3-5 სამუშაო დღე',
} as const;

export const TBILISI_REGION_EXPRESS_PRICE: Record<string, number> = {
  'vake-saburtalo': DELIVERY_PRICES.expressCentral,
  'didube-chughureti': DELIVERY_PRICES.expressCentral,
  'dzveli-tbilisi': DELIVERY_PRICES.expressCentral,
  'isani-samgori': DELIVERY_PRICES.expressOuter,
  'gldani-nadzaladevi': DELIVERY_PRICES.expressOuter,
};

export const TBILISI_REGIONS: ComboboxItems[] = [
  { value: 'vake-saburtalo', label: 'ვაკე-საბურთალო' },
  { value: 'didube-chughureti', label: 'დიდუბე-ჩუღურეთი' },
  { value: 'dzveli-tbilisi', label: 'ძველი თბილისი' },
  { value: 'isani-samgori', label: 'ისანი-სამგორი' },
  { value: 'gldani-nadzaladevi', label: 'გლდანი-ნაძალადევი' },
];

export function tbilisiExpressPrice(region: string): number {
  return TBILISI_REGION_EXPRESS_PRICE[region] ?? DELIVERY_PRICES.expressOuter;
}

export const SAME_DAY_CUTOFF = { hour: 17, minute: 30 } as const;

export const SAME_DAY_RESUMES_AT = new Date('2027-01-04T00:00:00+04:00');

export function isSameDayPaused(now: Date = new Date()): boolean {
  return now < SAME_DAY_RESUMES_AT;
}

export const HIGH_MOUNTAIN_CITIES: ReadonlySet<string> = new Set([
  'mestia',
  'oni',
  'ambrolauri',
  'khulo',
  'shuakhevi',
]);

export const CHECKOUT_STRINGS = {
  sameDayUnavailableSuffix: '(შესაძლებელია 17:30-მდე გაფორმებულ შეკვეთებზე)',
  sameDayPausedSuffix: '(ხელმისაწვდომი იქნება 4 იანვრიდან)',
  sameDayPaused: 'ხელმისაწვდომი იქნება 4 იანვრიდან',
  sameDayOutsideTbilisi: 'ხელმისაწვდომია მხოლოდ თბილისში',
  sameDayPastCutoff: 'ხელმისაწვდომია 17:30-მდე',
  sameDayLabelPrefix: '1 საათში მიწოდება',
  nextDayLabelPrefix: 'მომდევნო სამუშაო დღეს',
  fridayNextDayLabelPrefix: 'მიწოდება ორშაბათს',
  fridayNotice: 'პარასკევს გაფორმებული შეკვეთა ჩაბარდება ორშაბათს.',
  outsideTbilisiLabelPrefix: `მიწოდება ${DELIVERY_DURATIONS.outsideTbilisi}ში`,
  highMountainLabelPrefix: `მიწოდება ${DELIVERY_DURATIONS.highMountain}ში`,
  free: 'უფასო',
  highMountainNotice: `მაღალმთიან რეგიონში (სვანეთი, რაჭა, ხევსურეთი, თუშეთი, ზემო აჭარა) მიწოდების ღირებულებაა ${DELIVERY_PRICES.highMountain} ₾ და ხორციელდება ${DELIVERY_DURATIONS.highMountain}ში.`,
  cashOnDeliveryUnavailable: 'არ არის ხელმისაწვდომი 1 საათში მიწოდებისას',
  outsideTbilisiNotice: `თბილისის გარეთ მიწოდების ღირებულებაა ${DELIVERY_PRICES.outsideTbilisi} ₾ და ხორციელდება ${DELIVERY_DURATIONS.outsideTbilisi}ში. იმავე დღის მიწოდება ხელმისაწვდომია მხოლოდ თბილისში.`,
} as const;

export const CASH_ON_DELIVERY_FEE = {
  threshold: 40,
  flat: 2,
  rate: 0.05,
} as const;

export function cashOnDeliveryFee(subtotal: number): number {
  if (subtotal <= 0) return 0;
  return subtotal < CASH_ON_DELIVERY_FEE.threshold
    ? CASH_ON_DELIVERY_FEE.flat
    : subtotal * CASH_ON_DELIVERY_FEE.rate;
}

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  card: 'ბანკის ბარათი',
  cash_on_delivery: 'ადგილზე/კურიერთან გადახდა',
};

export function formatGel(value: number): string {
  return value === 0 ? CHECKOUT_STRINGS.free : `${value}₾`;
}
