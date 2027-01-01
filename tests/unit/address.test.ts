import { describe, expect, it } from 'vitest'
import { isWebUrl, resolveAddress } from '../../src/main/navigation/address'

describe('resolveAddress', () => {
  it.each([
    ['example.com', 'https://example.com/'],
    ['  example.com/a?b=c#d ', 'https://example.com/a?b=c#d'],
    ['http://example.com', 'http://example.com/'],
    ['sub.example.co.uk:8443/x', 'https://sub.example.co.uk:8443/x'],
    ['localhost:3000', 'http://localhost:3000/'],
    ['127.0.0.1:8080/a', 'http://127.0.0.1:8080/a'],
    ['[::1]:5173', 'http://[::1]:5173/']
  ])('opens %s', (input, url) => expect(resolveAddress(input)).toBe(url))

  it.each([
    'electron tutorial',
    'what is example.com',
    '3.14',
    'hello',
    'name@example.com',
    'javascript:alert(1)',
    'file:///C:/Windows/win.ini',
    'data:text/html,hi',
    'a&b=c'
  ])('searches for %s', (input) =>
    expect(resolveAddress(input)).toBe(`https://www.google.com/search?q=${encodeURIComponent(input)}`)
  )

  it('ignores blank input', () => expect(resolveAddress('   ')).toBeNull())
})

describe('isWebUrl', () => {
  it.each(['http://a.com', 'https://a.com'])('allows %s', (url) => expect(isWebUrl(url)).toBe(true))
  it.each(['file:///etc/passwd', 'javascript:alert(1)', 'about:blank', 'data:text/html,x', '', 'nope'])(
    'refuses %s',
    (url) => expect(isWebUrl(url)).toBe(false)
  )
})
