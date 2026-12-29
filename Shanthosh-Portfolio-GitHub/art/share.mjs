import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({channel:'chrome'})
const page=await browser.newPage({viewport:{width:1200,height:630}})
await page.goto(pathToFileURL('art/og.html').href)
await page.evaluate(()=>document.fonts.ready)
await page.screenshot({path:'public/og.png'})
await browser.close()
