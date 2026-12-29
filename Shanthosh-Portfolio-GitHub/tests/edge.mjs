// Isolated check of the file-based preview. No listening port.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'msedge',headless:true})
try{
  const page=await browser.newPage({viewport:{width:390,height:844},offline:true,reducedMotion:'reduce'})
  page.setDefaultTimeout(6000)
  await page.goto(pathToFileURL('preview/index.html').href)
  assert.equal(await page.locator('h1').textContent(),'C.E. SHANTHOSH')
  await page.locator('.actions .primary').click()
  await page.waitForFunction(()=>document.querySelector('video').currentTime>0)
  await page.keyboard.press('Escape')
  await page.locator('.hamburger').click()
  await page.locator('nav a[href="#work"]').click()
  assert.ok(page.url().endsWith('#work'))
  await page.setViewportSize({width:1440,height:900})
  await page.locator('nav a[href="#home"]').click()
  await page.getByRole('button',{name:'Light theme'}).click()
  await page.waitForSelector('html[data-theme="light"]')
  console.log('Edge offline preview: playback, Escape, mobile menu, anchors and light mode passed.')
}finally{await browser.close()}
