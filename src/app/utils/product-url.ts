import { ProductResponse } from '@core/interfaces/products.interface';
import { generateProductSlug } from './slug';
import { SITE_ORIGIN } from './store-info';

export function getProductPageUrl(product: ProductResponse): string {
  const slug = product.seo?.slug?.trim() || generateProductSlug(product.data.name);
  return `${SITE_ORIGIN}/products/${slug}/${product.data.id}`;
}
