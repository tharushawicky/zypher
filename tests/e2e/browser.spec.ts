import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { FiltersEngine } from '@ghostery/adblocker'
import { _electron, expect, test as base, type ElectronApplication, type Page } from '@playwright/test'

/** Set ZYPHER_EXECUTABLE to run the same tests against a packaged build. */
const executablePath = process.env.ZYPHER_EXECUTABLE

const pages: Record<string, string> = {
  '/one': '<title>Page one</title><a id="next" href="/two">two</a>',
  '/two': '<title>Page two</title>',
  '/ads': `<title>Ads</title><div class="test-ad">ad</div>
    <script src="/ad-script.js"></script><script src="/track.js"></script><script src="/ok.js"></script>`,
  '/opener': `<title>Opener</title><script>addEventListener('message', (e) => (document.title = e.data))</script>
    <button onclick="window.open('/popup')">open</button>`,
  '/popup': `<title>Popup</title><script>opener.postMessage('opener linked', '*')</script>`
}

interface Fixtures {
  site: string
  electronApp: ElectronApplication
  ui: Page
}

const test = base.extend<Fixtures>({
  site: async ({}, use) => {
    const server: Server = createServer((request, response) => {
      const body = pages[request.url ?? '']
      if (body) return void response.setHeader('content-type', 'text/html').end(body)
      if (request.url?.endsWith('.js')) {
        response.setHeader('content-type', 'text/javascript')
        return void response.end(`window.loaded = [...(window.loaded ?? []), '${request.url}']`)
      }
      response.writeHead(404).end()
    })
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
    await use(`http://127.0.0.1:${(server.address() as AddressInfo).port}`)
    server.closeAllConnections()
    server.close()
  },
  electronApp: async ({}, use) => {
    const userData = mkdtempSync(join(tmpdir(), 'zypher-e2e-'))
    // A small ready-made engine keeps the tests offline and repeatable.
    mkdirSync(join(userData, 'filters'))
    const save = (name: string, rules: string): void =>
      writeFileSync(join(userData, 'filters', name), FiltersEngine.parse(rules).serialize())
    save('engine.bin', '/ad-script.js\n/track.js\n127.0.0.1,localhost##.test-ad')
    save('trackers.bin', '/track.js')
    const args = [`--user-data-dir=${userData}`]
    const app = await _electron.launch(executablePath ? { executablePath, args } : { args: ['.', ...args] })
    await use(app)
    await app.close()
    rmSync(userData, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  },
  ui: async ({ electronApp }, use) => {
    const ui = await electronApp.firstWindow()
    await ui.getByRole('tab').first().waitFor()
    await use(ui)
  }
})

const address = (ui: Page) => ui.getByLabel('Address and search')

async function visit(ui: Page, url: string): Promise<void> {
  await address(ui).fill(url)
  await address(ui).press('Enter')
}

/** Runs code as a user action in the page whose address ends with `path`. */
function inPage<T>(app: ElectronApplication, path: string, code: string): Promise<T> {
  return app.evaluate(
    ({ webContents }, [suffix, script]) =>
      webContents
        .getAllWebContents()
        .find((contents) => contents.getURL().endsWith(suffix!))!
        .executeJavaScript(script!, true),
    [path, code]
  )
}

test('navigates, goes back and forward, and returns home', async ({ ui, site, electronApp }) => {
  await visit(ui, `${site}/one`)
  await expect(ui.getByRole('tab', { name: 'Page one' })).toBeVisible()
  await inPage(electronApp, '/one', `document.querySelector('#next').click()`)
  await expect(address(ui)).toHaveValue(`${site}/two`)
  await ui.getByLabel('Back', { exact: true }).click()
  await expect(address(ui)).toHaveValue(`${site}/one`)
  await ui.getByLabel('Forward', { exact: true }).click()
  await expect(address(ui)).toHaveValue(`${site}/two`)
  await ui.getByLabel('Home', { exact: true }).click()
  await expect(ui.getByRole('heading', { name: 'Zypher' })).toBeVisible()
  await ui.getByLabel('Back', { exact: true }).click()
  await expect(address(ui)).toHaveValue(`${site}/two`)
})

test('keeps tabs separate and draws only the active page below the toolbar', async ({ ui, site, electronApp }) => {
  await visit(ui, `${site}/one`)
  await expect(ui.getByRole('tab', { name: 'Page one' })).toBeVisible()
  await ui.getByLabel('New tab').click()
  await expect(ui.getByRole('tab')).toHaveCount(2)
  await expect(address(ui)).toBeFocused()
  await visit(ui, `${site}/two`)
  await expect(ui.getByRole('tab', { name: 'Page two' })).toHaveAttribute('aria-selected', 'true')

  const views = await electronApp.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows()[0]!
      .contentView.children.filter((view) => 'webContents' in view)
      .map((view) => ({
        url: (view as Electron.WebContentsView).webContents.getURL(),
        visible: view.getVisible(),
        bounds: view.getBounds()
      }))
  )
  const shown = views.filter((view) => view.visible && view.url.startsWith(site))
  expect(shown.map((view) => view.url)).toEqual([`${site}/two`])
  const area = (await ui.locator('main').boundingBox())!
  expect(shown[0]!.bounds.y).toBe(Math.round(area.y))
  expect(Math.abs(shown[0]!.bounds.height - area.height)).toBeLessThanOrEqual(1)

  await ui.getByLabel('Close Page two').click()
  await expect(ui.getByRole('tab')).toHaveCount(1)
  await expect(address(ui)).toHaveValue(`${site}/one`)
})

const allScripts = ['/ad-script.js', '/track.js', '/ok.js']
const adDisplay = (app: ElectronApplication) =>
  inPage(app, '/ads', `getComputedStyle(document.querySelector('.test-ad')).display`)

test('blocks ads and trackers, counts them apart, and can be turned off', async ({ ui, site, electronApp }) => {
  await expect(ui.getByText('Ads and trackers are being blocked.')).toBeVisible()
  await visit(ui, `${site}/ads`)
  await ui.getByLabel('Privacy: 2 blocked on this page').click()
  expect(await inPage(electronApp, '/ads', 'window.loaded')).toEqual(['/ok.js'])
  await expect.poll(() => adDisplay(electronApp)).toBe('none')

  const panel = ui.getByRole('complementary', { name: 'Privacy' })
  for (const period of ['This page', 'Today', 'All time']) {
    await expect(panel.getByRole('region', { name: period }).getByRole('definition')).toHaveText(['1', '1'])
  }
  await panel.getByText('Blocked servers (2)').click()
  await expect(panel.getByRole('listitem')).toHaveCount(2)

  await panel.getByRole('switch', { name: 'Block ads and trackers' }).click()
  await expect(ui.getByLabel('Privacy: blocking is off')).toBeVisible()
  await ui.getByLabel('Reload', { exact: true }).click()
  await expect.poll(() => inPage(electronApp, '/ads', 'window.loaded')).toEqual(allScripts)
})

test('turns blocking off for one site only', async ({ ui, site, electronApp }) => {
  await expect(ui.getByText('Ads and trackers are being blocked.')).toBeVisible()
  await visit(ui, `${site}/ads`)
  await ui.getByLabel('Privacy: 2 blocked on this page').click()
  await ui.getByRole('switch', { name: 'Block on 127.0.0.1' }).click()
  await expect(ui.getByLabel('Privacy: blocking is off for this site')).toBeVisible()
  await expect.poll(() => inPage(electronApp, '/ads', 'window.loaded')).toEqual(allScripts)
  await expect.poll(() => adDisplay(electronApp)).toBe('block')

  // The same server under another name is a different site, so it stays protected.
  await visit(ui, `${site.replace('127.0.0.1', 'localhost')}/ads`)
  await expect(ui.getByLabel('Privacy: 2 blocked on this page')).toBeVisible()
  await expect.poll(() => adDisplay(electronApp)).toBe('none')

  await visit(ui, `${site}/ads`)
  await ui.getByLabel('Block on 127.0.0.1 again').click()
  await ui.getByLabel('Reload', { exact: true }).click()
  await expect(ui.getByLabel('Privacy: 2 blocked on this page')).toBeVisible()
})

test('updates filters without a restart and keeps the old ones if that fails', async ({ ui, site, electronApp }) => {
  const serveLists = (status: number) =>
    electronApp.evaluate((_electron, code) => {
      globalThis.fetch = async (url) =>
        new Response(
          String(url).endsWith('.json')
            ? '{"redirects":[],"scriptlets":[]}'
            : String(url).endsWith('easylist.txt')
              ? '/ok.js'
              : '',
          { status: code }
        )
    }, status)

  await expect(ui.getByText('Ads and trackers are being blocked.')).toBeVisible()
  await ui.getByLabel('Privacy: 0 blocked on this page').click()
  await serveLists(500)
  await ui.getByRole('button', { name: 'Update now' }).click()
  await expect(ui.getByText('The last update failed.')).toBeVisible()
  await visit(ui, `${site}/ads`)
  await expect(ui.getByLabel('Privacy: 2 blocked on this page')).toBeVisible()

  await serveLists(200)
  await ui.getByRole('button', { name: 'Update now' }).click()
  await expect(ui.getByText(/^Updated /)).toBeVisible()
  await ui.getByLabel('Reload', { exact: true }).click()
  await expect(ui.getByLabel('Privacy: 1 blocked on this page')).toBeVisible()
  expect(await inPage(electronApp, '/ads', 'window.loaded')).toEqual(['/ad-script.js', '/track.js'])
})

test('opens popups as tabs that stay linked to their opener', async ({ ui, site, electronApp }) => {
  await visit(ui, `${site}/opener`)
  await expect(ui.getByRole('tab', { name: 'Opener', exact: true })).toBeVisible()
  await inPage(electronApp, '/opener', `document.querySelector('button').click()`)
  await expect(ui.getByRole('tab', { name: 'Popup' })).toBeVisible()
  await expect(ui.getByRole('tab', { name: 'opener linked' })).toBeVisible()
  expect(await electronApp.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length)).toBe(1)
})

test('gives web pages no access to Zypher or Node', async ({ ui, site, electronApp }) => {
  await visit(ui, `${site}/one`)
  await expect(ui.getByRole('tab', { name: 'Page one' })).toBeVisible()
  expect(
    await inPage(electronApp, '/one', `[typeof zypher, typeof require, typeof process, typeof ipcRenderer]`)
  ).toEqual(['undefined', 'undefined', 'undefined', 'undefined'])
  expect(
    await inPage(electronApp, '/one', `Notification.requestPermission()`)
  ).toBe('denied')
  expect(await inPage(electronApp, '/one', 'navigator.userAgent')).not.toMatch(/electron|zypher/i)
})

test('shows an error page when a site is unreachable', async ({ ui }) => {
  await visit(ui, 'http://127.0.0.1:1/')
  await expect(ui.getByRole('alert')).toContainText('This page didn’t load')
  await expect(address(ui)).toHaveValue('http://127.0.0.1:1/')
})
