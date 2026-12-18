import { Injectable, PLATFORM_ID, computed, effect, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { PartnerDraftLine } from '@core/interfaces/partner.interface';
import { CartItem, ProductResponse } from '@core/interfaces/products.interface';

const DRAFT_STORAGE_KEY = 'tene_partner_draft';

function sameLine(a: PartnerDraftLine, productId: string, color: string | null): boolean {
  return a.product_id === productId && a.color === color;
}

@Injectable({
  providedIn: 'root',
})
export class PartnerDraftService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly lines = signal<PartnerDraftLine[]>(this.load());
  readonly count = computed(() => this.lines().reduce((sum, line) => sum + line.quantity, 0));

  constructor() {
    effect(() => this.save(this.lines()));
  }

  addProduct(response: ProductResponse, color: string | null = null): void {
    const colors = [...new Set(response.images.map((img) => img.color).filter(Boolean))];
    const selectedColor = color ?? (colors.length === 1 ? colors[0] : null);
    const image =
      response.images.find((img) => selectedColor && img.color === selectedColor) ??
      response.images.find((img) => img.is_primary) ??
      response.images[0];

    this.add({
      product_id: response.data.id,
      product_name: response.data.name,
      sku: response.data.sku,
      image_uuid: image?.image_uuid ?? null,
      image_extension: image?.extension ?? null,
      color: selectedColor,
      colors,
      quantity: 1,
      sale_price: '',
    });
  }

  importCart(items: CartItem[]): void {
    for (const item of items) {
      this.add({
        product_id: item.product.id,
        product_name: item.product.name,
        sku: item.product.sku,
        image_uuid: item.selectedImageId || null,
        image_extension: item.selectedImageExtension || null,
        color: item.selectedColor || null,
        colors: item.selectedColor ? [item.selectedColor] : [],
        quantity: item.quantity,
        sale_price: '',
      });
    }
  }

  update(index: number, patch: Partial<PartnerDraftLine>): void {
    this.lines.update((lines) => lines.map((line, i) => (i === index ? { ...line, ...patch } : line)));
  }

  remove(index: number): void {
    this.lines.update((lines) => lines.filter((_, i) => i !== index));
  }

  clear(): void {
    this.lines.set([]);
  }

  private add(line: PartnerDraftLine): void {
    this.lines.update((lines) => {
      const existing = lines.findIndex((l) => sameLine(l, line.product_id, line.color));
      if (existing === -1) return [...lines, line];
      return lines.map((l, i) => (i === existing ? { ...l, quantity: l.quantity + line.quantity } : l));
    });
  }

  private load(): PartnerDraftLine[] {
    if (!this.isBrowser) return [];
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as PartnerDraftLine[]) : [];
    } catch {
      return [];
    }
  }

  private save(lines: PartnerDraftLine[]): void {
    if (!this.isBrowser) return;
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(lines));
  }
}
