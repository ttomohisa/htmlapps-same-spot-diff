'use strict'
// Requires Playwright. Run after building with node scripts/verify-ux.cjs [browser].
const { strict: assert } = require('node:assert')
const { pathToFileURL } = require('node:url')
const path = require('node:path')
const { chromium, firefox, webkit } = require('playwright')
const engine = process.argv[2] || 'chromium'
const sizes = [[320, 680], [360, 800], [375, 810], [390, 844], [430, 932], [1280, 900], [1360, 900]]
const entry = path.resolve(__dirname, '..', 'dist', 'index.html')

async function run() {
  const browser = await ({ chromium, firefox, webkit })[engine].launch()
  try {
    for (const [width, height] of sizes) {
      for (const language of ['ja-JP', 'en-US']) {
        const touch = width < 1000
        const context = await browser.newContext({
          viewport: { width, height }, hasTouch: touch, locale: language,
          isMobile: touch && engine !== 'firefox', reducedMotion: 'reduce',
        })
        try {
          const page = await context.newPage()
          page.setDefaultTimeout(13000)
          const issues = []
          page.on('pageerror', e => issues.push(e.message))
          await page.goto(pathToFileURL(entry).href, { waitUntil: 'load' })
          const get = s => page.locator(s).first()
          const press = item => touch ? item.tap() : item.click()
          const lang = get('[data-bk-action="language"]:visible')
          await lang.waitFor({ state: 'visible' })
          if (!(await page.locator('html').getAttribute('lang')).startsWith(language.slice(0, 2))) {
            await press(lang)
          }
          await page.waitForTimeout(320)
          assert((await page.locator('html').getAttribute('lang')).startsWith(language.slice(0, 2)))
          // A fixed pattern provides enough unique features for the local image matcher.
          const png = await page.evaluate(() => {
            const canvas = document.createElement('canvas')
            canvas.width = 480
            canvas.height = 360
            const ctx = canvas.getContext('2d')
            ctx.fillStyle = 'white'
            ctx.fillRect(0, 0, canvas.width, canvas.height)
            for (let i = 0; i < 150; i++) {
              ctx.fillStyle = 'hsl(' + i * 19 + ' 70% 33%)'
              ctx.fillRect(i * 13 % 466, i * i % 340, 5 + i % 27, 5 + i % 17)
              ctx.fillText(String(i), i * 67 % 468, i * 59 % 350)
            }
            return canvas.toDataURL().split(',')[1]
          })
          for (const name of ['reference', 'compare']) {
            const pending = page.waitForEvent('filechooser')
            await press(get('#' + name + 'Dropzone'))
            const picker = await pending
            assert.equal(await picker.element().getAttribute('id'), name + 'Input')
            await picker.setFiles({ name: 'sample.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') })
          }
          await press(get('#compareButton'))
          const status = get('.phase-line[aria-live="polite"] #phaseTitle')
          const message = language === 'ja-JP' ? '比較が完了しました' : 'Comparison complete'
          await page.waitForFunction(text => document.querySelector('#phaseTitle').textContent.trim() === text ||
            document.querySelector('#errorBox.show'), message, { timeout: 40000 })
          assert(await status.isVisible())
          assert.equal((await status.textContent()).trim(), message)
          const blink = get('#blinkControl')
          assert(await blink.isHidden(), 'Blink controls are visible immediately after comparison')
          const sizesToCheck = touch ? [[844, 390], [320, 640], [width, height]] : [[width, height]]
          for (const [w, h] of sizesToCheck) {
            await page.setViewportSize({ width: w, height: h })
            await page.waitForTimeout(190)
            assert.equal(await page.locator('#appToast.show').count(), 0, 'Duplicate completion notice covers the results')
            assert(await get('#saveButton').isEnabled())
          }
          await press(get('button[data-view="blink"]'))
          const speed = get('#blinkSpeedSelect')
          assert.equal(await speed.evaluate(el => el.labels[0].textContent.trim()), language === 'ja-JP' ? '切り替え速度' : 'Blink speed')
          const pause = get('#blinkToggleButton')
          await pause.waitFor({ state: 'visible' })
          const rotations = touch ? [[width, height], [height, width], [width, height]] : [[width, height]]
          for (const [w, h] of rotations) {
            await page.setViewportSize({ width: w, height: h })
            await page.waitForFunction(() => {
              const controls = document.querySelector('#blinkControl').getBoundingClientRect()
              const bar = document.querySelector('#mobileBar').getBoundingClientRect()
              return controls.top >= document.querySelector('.app-header').getBoundingClientRect().bottom &&
                controls.bottom <= (bar.height ? bar.top : innerHeight)
            })
            for (const control of [speed, pause]) {
              assert(await control.evaluate(el => {
                const r = el.getBoundingClientRect()
                return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
              }), `Blink control is covered at ${w}×${h}`)
            }
          }
          await speed.selectOption('1000')
          assert.equal(await speed.inputValue(), '1000')
          const oldLabel = await pause.innerText()
          await press(pause)
          assert.notEqual(await pause.innerText(), oldLabel)
          await press(pause)
          assert.equal(await pause.innerText(), oldLabel)
          await press(get('button[data-view="diff"]'))
          assert(await blink.isHidden(), 'Blink controls are still visible in View changes')
          assert.equal(await get('button[data-view="diff"]').getAttribute('aria-pressed'), 'true')
          // Identical inputs leave both region buttons disabled.
          await get('#fitViewButton').focus()
          await page.keyboard.press('Tab')
          assert(await get('#resultAdjustDetails > summary').evaluate(el => el === document.activeElement),
            'Tab should skip the hidden Blink controls')
          for (const view of ['overlay', 'slider', 'reference', 'aligned']) {
            if (view === 'reference') await press(get('#sourceViewDetails > summary'))
            const button = get(`button[data-view="${view}"]`)
            await press(button)
            assert.equal(await button.getAttribute('aria-pressed'), 'true')
            assert(await blink.isHidden(), `Blink controls are visible in ${view}`)
          }
          assert.deepEqual(issues, [])
          console.log('PASS', engine, width, height, language)
        } finally {
          await context.close()
        }
      }
    }
  } finally {
    await browser.close()
  }
}

run().catch(error => {
  console.error(error)
  process.exitCode = 1
})
