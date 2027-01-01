import { expect, it } from 'vitest'
import { commandSchemas } from '../../src/shared/ipc'

it('accepts a valid navigation', () => {
  expect(commandSchemas['nav:go'].safeParse({ tabId: 1, input: 'example.com' }).success).toBe(true)
})

it.each([
  ['nav:go', { tabId: '1', input: 'x' }],
  ['nav:go', { tabId: 1, input: 'x'.repeat(9000) }],
  ['tabs:close', { tabId: 1, extra: true }],
  ['layout:setContentBounds', { x: 0, y: 0, width: Infinity, height: 1 }],
  ['tabs:create', {}]
] as const)('rejects a malformed %s payload', (command, payload) => {
  expect(commandSchemas[command].safeParse(payload).success).toBe(false)
})
