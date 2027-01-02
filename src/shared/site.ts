/**
 * The site a page belongs to, as used by the allowlist: its host without "www.".
 * Subdomains count as separate sites. Returns null for anything that is not a web page.
 */
export function siteOf(url: string): string | null {
  const parsed = URL.parse(url)
  if (!parsed || (parsed.protocol !== 'http:' && parsed.protocol !== 'https:')) return null
  return parsed.hostname.replace(/^www\./, '').replace(/\.$/, '') || null
}
