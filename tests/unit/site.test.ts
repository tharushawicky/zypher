import { expect, it } from 'vitest'
import { siteOf } from '../../src/shared/site'

it.each([
  ['https://www.example.com/a?b#c', 'example.com'],
  ['https://example.com.:8443/', 'example.com'],
  ['http://127.0.0.1:3000/', '127.0.0.1'],
  ['https://news.example.com/', 'news.example.com'],
  ['about:blank', null],
  ['file:///C:/a.html', null],
  ['', null]
])('siteOf(%s) is %s', (url, site) => expect(siteOf(url)).toBe(site))
