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

function getPinError(pin) {
  const cleanPin = String(pin ?? '').trim()

  if (!cleanPin) {
    return 'PIN is required.'
  }

  if (cleanPin.length < 4 || cleanPin.length > 32) {
    return 'PIN must be between 4 and 32 characters.'
  }

  return ''
}

function getStatsError(wins, losses) {
  if (!Number.isInteger(wins) || wins < 0 || !Number.isInteger(losses) || losses < 0) {
    return 'Wins and losses must be non-negative integers.'
  }

  return ''
}

function getIdError(id) {
  const cleanId = String(id ?? '').trim()

  if (!cleanId) {
    return 'Player id is required.'
  }

  return ''
}

function handleApiError(error, res, fallbackLogPrefix) {
  if (error?.status) {
    return res.status(error.status).json({ error: error.message })
  }

  console.error(fallbackLogPrefix, error)
  return res.status(500).json({ error: 'Unable to complete that request right now.' })
}

export function createApp(store, options = {}) {
  const app = express()

  app.use(cors())
  app.use(express.json())

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true })
  })

  app.post('/api/auth/signup', async (req, res) => {
    try {
      const name = req.body?.name
      const pin = req.body?.pin
      const nameError = getNameError(name)
      const pinError = getPinError(pin)

      if (nameError) {
        return res.status(400).json({ error: nameError })
      }

      if (pinError) {
        return res.status(400).json({ error: pinError })
      }

      const player = await store.createPlayer(name, pin)
      return res.status(201).json({ player })
    } catch (error) {
      return handleApiError(error, res, 'POST signup error:')
    }
  })

  app.post('/api/auth/login', async (req, res) => {
    try {
      const name = req.body?.name
      const pin = req.body?.pin
      const nameError = getNameError(name)
      const pinError = getPinError(pin)

      if (nameError) {
        return res.status(400).json({ error: nameError })
      }

      if (pinError) {
        return res.status(400).json({ error: pinError })
      }

      const player = await store.authenticatePlayer(name, pin)
      return res.json({ player })
    } catch (error) {
      return handleApiError(error, res, 'POST login error:')
    }
  })

  app.get('/api/players/:id', async (req, res) => {
    try {
      const id = decodeURIComponent(req.params.id)
      const idError = getIdError(id)

      if (idError) {
        return res.status(400).json({ error: idError })
      }

      const player = await store.getPlayer(id)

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
      const pin = req.body?.pin
      const nameError = getNameError(name)
      const pinError = getPinError(pin)

      if (nameError) {
        return res.status(400).json({ error: nameError })
      }

      if (pinError) {
        return res.status(400).json({ error: pinError })
      }

      const player = await store.createPlayer(name, pin)
      return res.status(201).json({ player, created: true })
    } catch (error) {
      return handleApiError(error, res, 'POST player error:')
    }
  })

  app.patch('/api/players/:id/name', async (req, res) => {
    try {
      const id = decodeURIComponent(req.params.id)
      const nextName = req.body?.name
      const idError = getIdError(id)
      const nameError = getNameError(nextName)

      if (idError) {
        return res.status(400).json({ error: idError })
      }

      if (nameError) {
        return res.status(400).json({ error: nameError })
      }

      const player = await store.renamePlayer(id, nextName)
      return res.json({ player })
    } catch (error) {
      return handleApiError(error, res, 'PATCH player name error:')
    }
  })

  app.put('/api/players/:id', async (req, res) => {
    try {
      const id = decodeURIComponent(req.params.id)
      const idError = getIdError(id)

      if (idError) {
        return res.status(400).json({ error: idError })
      }

      const wins = Number(req.body?.wins)
      const losses = Number(req.body?.losses)
      const statsError = getStatsError(wins, losses)

      if (statsError) {
        return res.status(400).json({ error: statsError })
      }

      const player = await store.getPlayer(id)
      if (!player) {
        return res.status(404).json({ error: 'Player not found' })
      }

      const updatedPlayer = buildPlayer(player.name, wins, losses, player.id)
      const savedPlayer = await store.savePlayer(updatedPlayer)

      return res.json({ player: savedPlayer })
    } catch (error) {
      return handleApiError(error, res, 'PUT player error:')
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
