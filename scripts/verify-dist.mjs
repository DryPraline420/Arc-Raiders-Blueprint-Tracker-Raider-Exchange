import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { BLUEPRINTS, BLUEPRINT_CATEGORY_COUNTS } from '../src/data/blueprints.js'

const expectedTotal = 91
const uniqueNames = new Set(BLUEPRINTS.map(x => x.name))
if (BLUEPRINTS.length !== expectedTotal || uniqueNames.size !== expectedTotal) {
  throw new Error(`Blueprint catalogue must contain exactly 91 unique entries; got ${BLUEPRINTS.length} entries and ${uniqueNames.size} unique names.`)
}
for (const [category, expected] of Object.entries(BLUEPRINT_CATEGORY_COUNTS)) {
  const actual = BLUEPRINTS.filter(x => x.category === category).length
  if (actual !== expected) throw new Error(`Blueprint category ${category}: expected ${expected}, found ${actual}`)
}

const html = readFileSync('dist/index.html','utf8')
const assets = readdirSync('dist/assets')
const js = assets.filter(x => x.endsWith('.js'))
if (!js.length || !html.includes('/assets/') || !js.some(x => statSync(join('dist/assets',x)).size > 1000)) {
  throw new Error('Production entry check failed: compiled JavaScript bundle is missing or not referenced by dist/index.html')
}
if (html.includes('/src/main.jsx')) throw new Error('Production HTML references raw JSX instead of the compiled bundle')
console.log(`Verified ${BLUEPRINTS.length} unique ARC Raiders blueprints across ${Object.keys(BLUEPRINT_CATEGORY_COUNTS).length} groups.`)
console.log('Production entry verified: compiled Vite JavaScript bundle is present and referenced.')
