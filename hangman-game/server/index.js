import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createApp } from './app.js'
import { createPlayerStoreFromEnv } from './playerStore.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const distDir = path.resolve(__dirname, '../dist')
const port = Number(process.env.PORT ?? 3001)

// get the player store ready, then start the app
const store = await createPlayerStoreFromEnv()
const app = createApp(store, { serveClient: existsSync(distDir) })

app.listen(port, () => {
  console.log(`Hangman server is running on http://localhost:${port}`)
})
