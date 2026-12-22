import { inject, Injectable, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

const STORAGE_KEY = 'tene_referral';
const LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;
const CODE_PATTERN = /^[A-Z0-9]{4,16}$/;

interface StoredReferral {
  code: string;
  expires_at: number;
}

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

  captureFromUrl(): void {
    if (!this.isBrowser) return;
    const code = new URLSearchParams(window.location.search).get('ref');
    if (code) this.store(code);
  }

  store(value: string): void {
    const code = normalizeReferralCode(value);
    if (!this.isBrowser || !CODE_PATTERN.test(code)) return;
    const stored: StoredReferral = { code, expires_at: Date.now() + LIFETIME_MS };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
    } catch {
      return;
    }
  }

  read(): string {
    if (!this.isBrowser) return '';
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as StoredReferral | null;
      return stored && stored.expires_at > Date.now() ? stored.code : '';
    } catch {
      return '';
    }
  }

  clear(): void {
    if (this.isBrowser) localStorage.removeItem(STORAGE_KEY);
  }
}
