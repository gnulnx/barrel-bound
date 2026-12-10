import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createArcadeHost } from '../server/host.js'

const host = createArcadeHost({ port: 0, hostname: '127.0.0.1' })
const url = await host.listen()
let browser
const errors = []

async function player(width, height, touch = false) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch })
  const page = await context.newPage()
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.goto(url)
  await page.getByRole('link', { name: 'Play Neon Excite' }).click()
  await page.getByText('LAN online', { exact: true }).waitFor()
  return page
}

try {
  browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    args: ['--enable-unsafe-swiftshader'],
  })
  const hostPage = await player(1100, 850)
  const guest = await player(400, 760, true)
  await hostPage.locator('#nick').fill('Jet')
  await hostPage.getByRole('button', { name: 'Lime', exact: true }).click()
  await hostPage.getByRole('button', { name: /Seeded Series/ }).click()
  await hostPage.locator('#course-seed').fill('midnight')
  await guest.locator('#ready').click()
  await hostPage.locator('#ready').click()
  await hostPage.locator('#start').click()
  await guest.locator('.touch').waitFor()
  await guest.keyboard.down('KeyD')
  await hostPage.keyboard.down('ArrowRight')
  for (const page of [hostPage, guest])
    await page.waitForFunction(() => Number(document.querySelector('#speed').textContent) > 10)
  await guest.close()
  await hostPage.keyboard.press('ArrowDown')
  await hostPage.keyboard.down('Space')
  await hostPage.waitForFunction(() => document.querySelector('#heat-label').textContent.includes('TURBO'))
  await hostPage.keyboard.up('Space')
  await hostPage.getByText('Seeded Run 2', { exact: true }).waitFor({ timeout: 140000 })
  await hostPage.getByText(/Seeded Run 2 starts in/).waitFor()
  assert.equal(await hostPage.locator('#results tbody tr').count(), 4)
  assert.match(await hostPage.locator('#results tbody').innerText(), /Jet/)
  await hostPage.locator('#results').waitFor({ state: 'hidden' })
  await hostPage.locator('#lobby').waitFor({ state: 'hidden' })
  await hostPage.waitForFunction(() => Number(document.querySelector('#speed').textContent) > 10)
  await hostPage.keyboard.up('ArrowRight')
  assert.deepEqual(errors, [])
  console.log('PASS Two LAN riders, AI takeover, results, next seeded course, touch controls and browser console')
} finally {
  await browser?.close()
  await host.close()
}
