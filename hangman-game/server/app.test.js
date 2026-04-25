import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from './app.js'
import { createMemoryPlayerStore } from './playerStore.js'

describe('player API', () => {
  it('signs up and logs in a player account', async () => {
    const store = createMemoryPlayerStore()
    const app = createApp(store)

    const created = await request(app).post('/api/auth/signup').send({ name: 'Rakes', pin: '1234' })
    const playerId = created.body.player.id

    expect(created.status).toBe(201)
    expect(created.body.player).toMatchObject({
      id: expect.any(String),
      name: 'Rakes',
      wins: 0,
      losses: 0,
      gamesPlayed: 0,
      winPercentage: 0,
    })

    const loggedIn = await request(app).post('/api/auth/login').send({ name: 'Rakes', pin: '1234' })

    expect(loggedIn.status).toBe(200)
    expect(loggedIn.body.player.id).toBe(playerId)
  })

  it('prevents duplicate signup names', async () => {
    const store = createMemoryPlayerStore()
    const app = createApp(store)

    await request(app).post('/api/auth/signup').send({ name: 'Jordan', pin: '1111' })
    const duplicate = await request(app).post('/api/auth/signup').send({ name: 'Jordan', pin: '2222' })

    expect(duplicate.status).toBe(409)
    expect(duplicate.body.error).toMatch(/already taken/i)
  })

  it('updates wins/losses and renames for an existing player', async () => {
    const store = createMemoryPlayerStore()
    const app = createApp(store)

    const created = await request(app).post('/api/auth/signup').send({ name: 'Kai', pin: '8080' })
    const playerId = created.body.player.id

    const fetched = await request(app).get(`/api/players/${playerId}`)

    expect(fetched.status).toBe(200)
    expect(fetched.body.player.name).toBe('Kai')

    const updated = await request(app)
      .put(`/api/players/${playerId}`)
      .send({ wins: 2, losses: 1 })

    expect(updated.status).toBe(200)
    expect(updated.body.player).toMatchObject({
      id: playerId,
      name: 'Kai',
      wins: 2,
      losses: 1,
      gamesPlayed: 3,
      winPercentage: 67,
    })

    const renamed = await request(app)
      .patch(`/api/players/${playerId}/name`)
      .send({ name: 'Kai Prime' })

    expect(renamed.status).toBe(200)
    expect(renamed.body.player.name).toBe('Kai Prime')
  })
})
