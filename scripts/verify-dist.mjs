import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
const html = readFileSync('dist/index.html','utf8')
const assets = readdirSync('dist/assets')
const js = assets.filter(x=>x.endsWith('.js'))
if (!js.length || !html.includes('/assets/') || !js.some(x=>statSync(join('dist/assets',x)).size>1000)) {
  throw new Error('Production entry check failed: compiled JavaScript bundle is missing or not referenced by dist/index.html')
}
if (html.includes('/src/main.jsx')) throw new Error('Production HTML references raw JSX instead of the compiled bundle')
console.log('Production entry verified: compiled Vite JavaScript bundle is present and referenced.')
