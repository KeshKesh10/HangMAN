import express from 'express'
import cors from 'cors'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildPlayer, sanitizePlayerName } from './playerStore.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const distDir = path.resolve(__dirname, '../dist')

function getNameError(name) {
  const cleanName = sanitizePlayerName(name)

  if (!cleanName) {
    return 'Player name is required.'
  }

  if (cleanName.length > 40) {
    return 'Player name must be 40 characters or fewer.'
  }

  return ''
}

function getStatsError(wins, losses) {
  if (!Number.isInteger(wins) || wins < 0 || !Number.isInteger(losses) || losses < 0) {
    return 'Wins and losses must be non-negative integers.'
  }

  return ''
}

export function createApp(store, options = {}) {
  const app = express()

  app.use(cors())
  app.use(express.json())

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true })
  })

  app.get('/api/players/:name', async (req, res) => {
    try {
      const name = decodeURIComponent(req.params.name)
      const nameError = getNameError(name)

      if (nameError) {
        return res.status(400).json({ error: nameError })
      }

      const player = await store.getPlayer(name)

      if (!player) {
        return res.status(404).json({ error: 'Player not found' })
      }

      return res.json({ player })
    } catch (error) {
      console.error('GET player error:', error)
      return res.status(500).json({ error: 'Unable to get player right now.' })
    }
  })

  app.post('/api/players', async (req, res) => {
    try {
      const name = req.body?.name
      const nameError = getNameError(name)

      if (nameError) {
        return res.status(400).json({ error: nameError })
      }

      // if the player is already there, just send it back
      const existingPlayer = await store.getPlayer(name)
      if (existingPlayer) {
        return res.json({ player: existingPlayer, created: false })
      }

      const player = await store.createPlayer(name)
      return res.status(201).json({ player, created: true })
    } catch (error) {
      console.error('POST player error:', error)
      return res.status(500).json({ error: 'Unable to create player right now.' })
    }
  })

  app.put('/api/players/:name', async (req, res) => {
    try {
      const name = decodeURIComponent(req.params.name)
      const nameError = getNameError(name)

      if (nameError) {
        return res.status(400).json({ error: nameError })
      }

      const wins = Number(req.body?.wins)
      const losses = Number(req.body?.losses)
      const statsError = getStatsError(wins, losses)

      if (statsError) {
        return res.status(400).json({ error: statsError })
      }

      const player = await store.getPlayer(name)
      if (!player) {
        return res.status(404).json({ error: 'Player not found' })
      }

      const updatedPlayer = buildPlayer(name, wins, losses)
      const savedPlayer = await store.savePlayer(updatedPlayer)

      return res.json({ player: savedPlayer })
    } catch (error) {
      console.error('PUT player error:', error)
      return res.status(500).json({ error: 'Unable to update player right now.' })
    }
  })

  if (options.serveClient) {
    app.use(express.static(distDir))
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'))
    })
  }

  return app
}
