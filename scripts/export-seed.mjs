// Builds cms/seed/content.json from the site's built-in content (run: npm run cms:seed).
import fs from 'node:fs'
import path from 'node:path'
import { ALL_DEFAULTS } from '../src/content/defaults.js'

const out = JSON.parse(JSON.stringify(ALL_DEFAULTS))
const file = path.resolve(process.cwd(), 'cms/seed/content.json')
fs.mkdirSync(path.dirname(file), { recursive: true })
fs.writeFileSync(file, JSON.stringify(out, null, 1))
console.log(`Wrote ${Object.keys(out).length} documents to ${path.relative(process.cwd(), file)}`)
