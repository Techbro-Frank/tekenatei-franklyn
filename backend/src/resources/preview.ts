import { BadRequestException } from '@nestjs/common';
import { isIP } from 'node:net';

export interface LinkPreview {
  url: string;
  title: string | null;
  description: string | null;
  image: string | null;
  siteName: string | null;
  author: string | null;
  kind: 'article' | 'video' | 'course' | 'book' | 'document' | 'link';
}

const decode = (s: string) =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(+n))
    .replace(/\s+/g, ' ')
    .trim();

/** The YouTube video id in a link, if it is one. */
export function youtubeId(url: string) {
  const m = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/);
  return m?.[1] ?? null;
}

const COURSE_SITES = /udemy|coursera|edx\.org|udacity|pluralsight|skillshare|linkedin\.com\/learning|freecodecamp|khanacademy|alxafrica|deeplearning\.ai|frontendmasters|egghead|codecademy|datacamp/i;
const BOOK_SITES = /goodreads|books\.google|openlibrary|amazon\.[a-z.]+\/.*(?:dp|gp\/product)|oreilly\.com\/library/i;

function guessKind(url: URL, ogType: string | null): LinkPreview['kind'] {
  const href = url.href;
  if (youtubeId(href) || /vimeo\.com|loom\.com/.test(url.hostname) || ogType?.startsWith('video')) return 'video';
  if (/\.pdf$/i.test(url.pathname)) return 'document';
  if (COURSE_SITES.test(href)) return 'course';
  if (BOOK_SITES.test(href) || ogType === 'book' || ogType === 'books.book') return 'book';
  if (ogType === 'article') return 'article';
  return 'link';
}

/** Rejects links to this machine or private networks (the server fetches them). */
export function checkUrl(raw: string) {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new BadRequestException("That doesn't look like a link.");
  }
  if (!/^https?:$/.test(url.protocol)) throw new BadRequestException('Only http and https links are supported.');
  const host = url.hostname.replace(/^\[|\]$/g, '');
  const privateIp =
    isIP(host) &&
    (/^(10|127|0)\./.test(host) || host.startsWith('192.168.') || /^172\.(1[6-9]|2\d|3[01])\./.test(host) || host.startsWith('169.254.') || host === '::1' || /^f[cd]/i.test(host));
  if (privateIp || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal'))
    throw new BadRequestException('That link is not allowed.');
  return url;
}

async function fetchText(url: string, max = 600_000) {
  const res = await fetch(url, {
    redirect: 'follow',
    signal: AbortSignal.timeout(7000),
    headers: {
      'user-agent': 'Mozilla/5.0 (compatible; TFOffice/1.0; +https://tekenateifranklyn.tech)',
      accept: 'text/html,application/xhtml+xml',
      'accept-language': 'en',
    },
  });
  const type = res.headers.get('content-type') ?? '';
  if (!res.ok || !res.body) return { type, html: '' };
  if (!type.includes('html')) return { type, html: '' };
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (size < max) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.length;
  }
  void reader.cancel().catch(() => {});
  return { type, html: new TextDecoder().decode(Buffer.concat(chunks)) };
}

/** Title, description, picture and site name for a link (best effort, never throws for a bad page). */
export async function linkPreview(raw: string): Promise<LinkPreview> {
  const url = checkUrl(raw);
  const empty: LinkPreview = { url: url.href, title: null, description: null, image: null, siteName: url.hostname.replace(/^www\./, ''), author: null, kind: guessKind(url, null) };

  const yt = youtubeId(url.href);
  if (yt) {
    try {
      const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${yt}`)}`, {
        signal: AbortSignal.timeout(6000),
      });
      const d = (await r.json()) as { title?: string; author_name?: string };
      return { ...empty, title: d.title ?? null, author: d.author_name ?? null, siteName: 'YouTube', image: `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`, kind: 'video' };
    } catch {
      return { ...empty, siteName: 'YouTube', image: `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`, kind: 'video' };
    }
  }

  try {
    const { type, html } = await fetchText(url.href);
    if (type.includes('pdf')) return { ...empty, kind: 'document', title: decodeURIComponent(url.pathname.split('/').pop() ?? '') || null };
    if (!html) return empty;
    const head = html.slice(0, html.search(/<\/head>/i) + 1 || 200_000);
    const meta = (key: string) => {
      for (const tag of head.match(/<meta\b[^>]*>/gi) ?? []) {
        const name = tag.match(/\b(?:property|name|itemprop)\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase();
        if (name === key) {
          const content = tag.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
          const v = content?.[1] ?? content?.[2];
          if (v?.trim()) return decode(v);
        }
      }
      return null;
    };
    const titleTag = head.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
    let image = meta('og:image') ?? meta('og:image:url') ?? meta('twitter:image') ?? meta('twitter:image:src');
    if (image) {
      try {
        image = new URL(image, url).href;
      } catch {
        image = null;
      }
    }
    return {
      url: url.href,
      title: (meta('og:title') ?? meta('twitter:title') ?? (titleTag ? decode(titleTag) : null))?.slice(0, 300) ?? null,
      description: (meta('og:description') ?? meta('description') ?? meta('twitter:description'))?.slice(0, 600) ?? null,
      image,
      siteName: meta('og:site_name') ?? empty.siteName,
      author: meta('author') ?? meta('article:author') ?? meta('book:author'),
      kind: guessKind(url, meta('og:type')),
    };
  } catch {
    return empty;
  }
}
