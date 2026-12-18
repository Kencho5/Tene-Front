import slugify from 'slugify';

export function generateSlug(text: string): string {
  return slugify(text, {
    lower: true,
    strict: true,
    locale: 'en',
    remove: /[*+~.()'"!:@]/g
  });
}

export function generateProductSlug(productName: string): string {
  return generateSlug(productName);
}

const GEORGIAN_TO_LATIN: Record<string, string> = {
  ა: 'a', ბ: 'b', გ: 'g', დ: 'd', ე: 'e', ვ: 'v', ზ: 'z', თ: 't', ი: 'i', კ: 'k', ლ: 'l',
  მ: 'm', ნ: 'n', ო: 'o', პ: 'p', ჟ: 'zh', რ: 'r', ს: 's', ტ: 't', უ: 'u', ფ: 'p', ქ: 'k',
  ღ: 'gh', ყ: 'q', შ: 'sh', ჩ: 'ch', ც: 'ts', ძ: 'dz', წ: 'ts', ჭ: 'ch', ხ: 'kh', ჯ: 'j', ჰ: 'h',
};

export const RESERVED_CATEGORY_SLUGS = new Set([
  'bins', 'cart', 'checkout', 'products', 'search', 'category', 'brand', 'store', '404',
  'contact', 'where-to-buy', 'about', 'blog', 'coming-soon', 'auth', 'profile', 'admin', 'partner',
  'sitemap.xml', 'robots.txt',
]);

export function generateCategorySlug(text: string): string {
  return Array.from(text.toLowerCase(), (ch) => GEORGIAN_TO_LATIN[ch] ?? ch)
    .join('')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function isValidCategorySlug(slug: string): boolean {
  return isValidSlug(slug) && !RESERVED_CATEGORY_SLUGS.has(slug);
}

export function isValidSlug(slug: string): boolean {
  const slugPattern = /^[a-z0-9]+(-[a-z0-9]+)*$/;
  return slugPattern.test(slug);
}

export function slugsMatch(slug1: string, slug2: string): boolean {
  return generateSlug(slug1) === generateSlug(slug2);
}
