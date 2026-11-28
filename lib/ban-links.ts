// Profile links on banned-directory records (Instagram, TikTok, any web page).

export const MAX_BAN_LINKS = 3;

const KNOWN_SITES: Record<string, string> = {
  'instagram.com': 'Instagram',
  'tiktok.com': 'TikTok',
  'facebook.com': 'Facebook',
  'soundcloud.com': 'SoundCloud',
  'x.com': 'X',
  'twitter.com': 'X',
  'ra.co': 'Resident Advisor',
};

// "@handle" becomes an Instagram link; a bare "site.com/path" gets https://.
// Returns null for anything that is not a plain http(s) web address.
export function normalizeProfileLink(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;
  if (/^@[A-Za-z0-9._]{1,30}$/.test(raw)) return `https://instagram.com/${raw.slice(1)}`;
  if (/\s/.test(raw)) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    if (!url.hostname.includes('.') || url.username || url.password) return null;
    return url.href.length <= 300 ? url.href : null;
  } catch {
    return null;
  }
}

export function normalizeProfileLinks(inputs: unknown): string[] | null {
  if (!Array.isArray(inputs)) return null;
  const cleaned: string[] = [];
  for (const input of inputs) {
    if (typeof input !== 'string') return null;
    if (!input.trim()) continue;
    const link = normalizeProfileLink(input);
    if (!link) return null;
    if (!cleaned.includes(link)) cleaned.push(link);
  }
  return cleaned.length <= MAX_BAN_LINKS ? cleaned : null;
}

export function describeProfileLink(href: string): { site: string; label: string } {
  try {
    const url = new URL(href);
    const host = url.hostname.replace(/^(www|m)\./, '');
    const site = KNOWN_SITES[host];
    const first = url.pathname.split('/').filter(Boolean)[0];
    if (site) return { site, label: first ? `@${decodeURIComponent(first).replace(/^@/, '')}` : '' };
    return { site: host, label: url.pathname.length > 1 ? decodeURIComponent(url.pathname).slice(0, 40) : '' };
  } catch {
    return { site: 'Link', label: '' };
  }
}
