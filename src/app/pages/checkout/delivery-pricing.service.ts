import { Injectable, Signal, computed } from '@angular/core';
import {
  CHECKOUT_STRINGS,
  DELIVERY_PRICES,
  DeliveryTime,
  HIGH_MOUNTAIN_CITIES,
  SAME_DAY_CUTOFF,
  formatGel,
  isSameDayPaused,
  tbilisiExpressPrice,
} from './checkout.config';

export interface DeliveryPricingInputs {
  city: Signal<string>;
  region: Signal<string>;
  deliveryTime: Signal<string>;
  deliveryType: Signal<string>;
}

export interface DeliveryOption {
  value: DeliveryTime;
  label: string;
  disabled?: boolean;
}

@Injectable({ providedIn: 'root' })
export class DeliveryPricingService {
  private isWithinSameDayCutoff(now: Date = new Date()): boolean {
    if (now.getDay() === 0) return false;
    const { hour, minute } = SAME_DAY_CUTOFF;
    return now.getHours() < hour || (now.getHours() === hour && now.getMinutes() < minute);
  }

  readonly sameDayPaused = isSameDayPaused();
  readonly timeAllowsSameDay = !this.sameDayPaused && this.isWithinSameDayCutoff();
  readonly isFriday = new Date().getDay() === 5;

  create(inputs: DeliveryPricingInputs) {
    const isTbilisi = (city: string) => !city || city === 'tbilisi';

    const sameDayAvailable = computed(
      () => this.timeAllowsSameDay && isTbilisi(inputs.city()),
    );

    const sameDayUnavailableReason = computed(() => {
      const city = inputs.city();
      if (city && city !== 'tbilisi') return CHECKOUT_STRINGS.sameDayOutsideTbilisi;
      if (this.sameDayPaused) return CHECKOUT_STRINGS.sameDayPaused;
      if (!this.timeAllowsSameDay) return CHECKOUT_STRINGS.sameDayPastCutoff;
      return '';
    });

    const priceForTime = (time: DeliveryTime, city: string, region: string): number => {
      if (HIGH_MOUNTAIN_CITIES.has(city)) return DELIVERY_PRICES.highMountain;
      if (city && city !== 'tbilisi') return DELIVERY_PRICES.outsideTbilisi;
      if (time === 'same_day') return tbilisiExpressPrice(region);
      return DELIVERY_PRICES.nextDay;
    };

    const sameDayPrice = computed(() =>
      priceForTime('same_day', inputs.city(), inputs.region()),
    );
    const nextDayPrice = computed(() =>
      priceForTime('next_day', inputs.city(), inputs.region()),
    );

    const deliveryPrice = computed(() => {
      if (inputs.deliveryType() === 'pickup') return 0;
      const time = inputs.deliveryTime() as DeliveryTime | '';
      return priceForTime(
        time === 'same_day' ? 'same_day' : 'next_day',
        inputs.city(),
        inputs.region(),
      );
    });

    const deliveryNotice = computed(() => {
      const city = inputs.city();
      if (!city || city === 'tbilisi') {
        const nextDaySelected =
          inputs.deliveryType() !== 'pickup' && inputs.deliveryTime() !== 'same_day';
        return this.isFriday && nextDaySelected ? CHECKOUT_STRINGS.fridayNotice : '';
      }
      if (HIGH_MOUNTAIN_CITIES.has(city)) return CHECKOUT_STRINGS.highMountainNotice;
      return CHECKOUT_STRINGS.outsideTbilisiNotice;
    });

    const nextDayLabelPrefix = computed(() => {
      const city = inputs.city();
      if (HIGH_MOUNTAIN_CITIES.has(city)) return CHECKOUT_STRINGS.highMountainLabelPrefix;
      if (city && city !== 'tbilisi') return CHECKOUT_STRINGS.outsideTbilisiLabelPrefix;
      return this.isFriday
        ? CHECKOUT_STRINGS.fridayNextDayLabelPrefix
        : CHECKOUT_STRINGS.nextDayLabelPrefix;
    });

    const deliveryTimeOptions = computed<DeliveryOption[]>(() => {
      const city = inputs.city();
      const outsideTbilisi = !!city && city !== 'tbilisi';
      const options: DeliveryOption[] = [];

      if (!outsideTbilisi) {
        const available = sameDayAvailable();
        const sameDayBase = `${CHECKOUT_STRINGS.sameDayLabelPrefix} - ${formatGel(sameDayPrice())}`;
        const unavailableSuffix = this.sameDayPaused
          ? CHECKOUT_STRINGS.sameDayPausedSuffix
          : CHECKOUT_STRINGS.sameDayUnavailableSuffix;
        const sameDayLabel = available ? sameDayBase : `${sameDayBase} ${unavailableSuffix}`;
        options.push({ value: 'same_day', label: sameDayLabel, disabled: !available });
      }

      options.push({
        value: 'next_day',
        label: `${nextDayLabelPrefix()} - ${formatGel(nextDayPrice())}`,
      });
      return options;
    });

    return {
      sameDayAvailable,
      sameDayUnavailableReason,
      sameDayPrice,
      nextDayPrice,
      deliveryPrice,
      deliveryNotice,
      deliveryTimeOptions,
      nextDayLabelPrefix,
    };
  }
}
