/**
 * Tells Bing, Yandex and other IndexNow search engines that Papairo's pages changed, so they recrawl fast.
 * Run after a deploy that changes page content:  npm run indexnow
 * The key file public/f76c5cfd1d724263790be4ed404d3a17.txt must stay published at the site root.
 */
import { readFileSync } from 'node:fs'
const key = 'f76c5cfd1d724263790be4ed404d3a17'
const urlList = JSON.parse(readFileSync(new URL('./seo-urls.json', import.meta.url), 'utf8'))
const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: 'papairo.com', key, keyLocation: `https://papairo.com/${key}.txt`, urlList }),
})
console.log(`IndexNow: ${res.status} ${res.statusText} for ${urlList.length} URLs`)
