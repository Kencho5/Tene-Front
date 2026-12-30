import { inject, Injectable, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

const CODE_PATTERN = /^[A-Z0-9]{4,16}$/;

export function normalizeReferralCode(value: string): string {
  return value.trim().toUpperCase();
}

export function isValidReferralCode(value: string): boolean {
  return CODE_PATTERN.test(normalizeReferralCode(value));
}

@Injectable({
  providedIn: 'root',
})
export class ReferralCodeService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private checkoutCode = '';

  captureFromUrl(): void {
    this.setForCheckout(this.readFromUrl());
  }

  readFromUrl(): string {
    if (!this.isBrowser) return '';
    const code = new URLSearchParams(window.location.search).get('ref') ?? '';
    return isValidReferralCode(code) ? normalizeReferralCode(code) : '';
  }

  setForCheckout(value: string): void {
    if (this.isBrowser && isValidReferralCode(value)) {
      this.checkoutCode = normalizeReferralCode(value);
    }
  }

  readForCheckout(): string {
    return this.checkoutCode;
  }

  clear(): void {
    this.checkoutCode = '';
  }
}
