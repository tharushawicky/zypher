const SEARCH_URL = 'https://www.google.com/search?q='
const IPV4 = /^\d{1,3}(\.\d{1,3}){3}$/

/** Only http and https pages may load in a tab. Blocks file:, javascript:, data: and custom schemes. */
export function isWebUrl(url: string): boolean {
  const protocol = URL.parse(url)?.protocol
  return protocol === 'http:' || protocol === 'https:'
}

/** Turns address-bar text into a URL: an address if it looks like one, otherwise a search. */
export function resolveAddress(input: string): string | null {
  const text = input.trim()
  if (!text) return null
  if (/^https?:\/\//i.test(text) && URL.canParse(text)) return new URL(text).href
  return bareHostUrl(text) ?? SEARCH_URL + encodeURIComponent(text)
}

function bareHostUrl(text: string): string | null {
  if (/\s/.test(text)) return null
  const authority = text.split(/[/?#]/, 1)[0] ?? ''
  if (authority.includes('@')) return null

  const typedHost = authority.replace(/:\d+$/, '')
  const isLocal = typedHost.toLowerCase() === 'localhost' || typedHost === '[::1]' || IPV4.test(typedHost)
  if (!isLocal && !/^[^:]+\.[\p{L}][\p{L}\p{N}-]*[\p{L}\p{N}]$/u.test(typedHost)) return null

  // Local servers rarely have certificates, so they default to http.
  return URL.parse(`${isLocal ? 'http' : 'https'}://${text}`)?.href ?? null
}
