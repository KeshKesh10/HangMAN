import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from './app.js'
import { createMemoryPlayerStore } from './playerStore.js'

describe('player API', () => {
  it('creates and fetches a player record', async () => {
    const store = createMemoryPlayerStore()
    const app = createApp(store)

    const created = await request(app).post('/api/players').send({ name: 'Rakes' })

    expect(created.status).toBe(201)
    expect(created.body.player).toMatchObject({
      name: 'Rakes',
      wins: 0,
      losses: 0,
      gamesPlayed: 0,
      winPercentage: 0,
    })

    const fetched = await request(app).get('/api/players/Rakes')

    expect(fetched.status).toBe(200)
    expect(fetched.body.player.name).toBe('Rakes')
  })

  it('updates wins and losses for an existing player', async () => {
    const store = createMemoryPlayerStore()
    const app = createApp(store)

    await request(app).post('/api/players').send({ name: 'Jordan' })
    const updated = await request(app)
      .put('/api/players/Jordan')
      .send({ wins: 2, losses: 1 })

    expect(updated.status).toBe(200)
    expect(updated.body.player).toMatchObject({
      name: 'Jordan',
      wins: 2,
      losses: 1,
      gamesPlayed: 3,
      winPercentage: 67,
    })
  })
})
