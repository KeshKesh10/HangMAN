// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import { cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App.jsx'

function createJsonResponse(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => data,
  }
}

describe('App player flow', () => {
  beforeEach(() => {
    window.localStorage.clear()

    const randomValues = [0, 0.17, 0.23, 0.41]
    let randomIndex = 0

    vi.spyOn(Math, 'random').mockImplementation(() => {
      const value = randomValues[randomIndex % randomValues.length]
      randomIndex += 1
      return value
    })

    global.fetch = vi.fn(async (url, options = {}) => {
      if (url === '/api/auth/signup' && options.method === 'POST') {
        const body = JSON.parse(options.body)

        if (body.name === 'Alex') {
          return createJsonResponse({
            player: {
              id: 'player-alex-1',
              name: 'Alex',
              wins: 0,
              losses: 0,
              gamesPlayed: 0,
              winPercentage: 0,
            },
          }, 201)
        }

        return createJsonResponse({
          player: {
            id: 'player-maya-1',
            name: 'Maya',
            wins: 0,
            losses: 0,
            gamesPlayed: 0,
            winPercentage: 0,
          },
        }, 201)
      }

      if (url === '/api/auth/login' && options.method === 'POST') {
        const body = JSON.parse(options.body)

        if (body.name === 'Alex' && body.pin === '1234') {
          return createJsonResponse({
            player: {
              id: 'player-alex-1',
              name: 'Alex',
              wins: 0,
              losses: 0,
              gamesPlayed: 0,
              winPercentage: 0,
            },
          })
        }

        return createJsonResponse({ error: 'Invalid name or PIN.' }, 401)
      }

      if (url === '/api/players/player-maya-1' && options.method === 'PUT') {
        return createJsonResponse({
          player: {
            id: 'player-maya-1',
            name: 'Maya',
            wins: 1,
            losses: 0,
            gamesPlayed: 1,
            winPercentage: 100,
          },
        })
      }

      if (url === '/api/players/player-alex-1/name' && options.method === 'PATCH') {
        return createJsonResponse({
          player: {
            id: 'player-alex-1',
            name: 'Alex Prime',
            wins: 0,
            losses: 0,
            gamesPlayed: 0,
            winPercentage: 0,
          },
        })
      }

      return createJsonResponse({ error: 'Unexpected request' }, 500)
    })
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('supports signup, rename, logout, and login in the same session', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.type(screen.getByLabelText(/player name/i), 'Alex')
    await user.type(screen.getByLabelText(/^pin$/i), '1234')
    await user.click(screen.getByRole('button', { name: /sign up/i }))

    expect(await screen.findByText(/welcome, alex! account created\./i)).toBeInTheDocument()
    await user.clear(screen.getByLabelText(/change display name/i))
    await user.type(screen.getByLabelText(/change display name/i), 'Alex Prime')
    await user.click(screen.getByRole('button', { name: /change name/i }))

    expect(await screen.findByText(/name updated\. you are now alex prime\./i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^logout$/i }))

    await user.type(screen.getByLabelText(/player name/i), 'Alex')
    await user.type(screen.getByLabelText(/^pin$/i), '1234')
    await user.click(screen.getByRole('button', { name: /log in/i }))

    expect(await screen.findByText(/welcome back, alex!/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /log in/i })).not.toBeInTheDocument()
    expect(screen.getByText(/win percentage:/i).parentElement).toHaveTextContent(/0\s*%/)
  })

  it('updates stats locally after a win and sends a put request', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.type(screen.getByLabelText(/player name/i), 'Maya')
    await user.type(screen.getByLabelText(/^pin$/i), '2468')
    await user.click(screen.getByRole('button', { name: /sign up/i }))
    await screen.findByText(/welcome, maya! account created\./i)

    await user.click(screen.getByRole('button', { name: /start game/i }))

    for (const letter of ['J', 'A', 'V', 'S', 'C', 'R', 'I', 'P', 'T']) {
      await user.click(screen.getByRole('button', { name: new RegExp(`guess ${letter}`, 'i') }))
    }

    expect(await screen.findByText(/winner!/i)).toBeInTheDocument()
    expect(screen.getByText(/wins:/i).parentElement).toHaveTextContent('1')
    expect(screen.getByText(/win percentage:/i).parentElement).toHaveTextContent(/100\s*%/)

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        '/api/players/player-maya-1',
        expect.objectContaining({
          method: 'PUT',
        }),
      )
    })
  })
})
