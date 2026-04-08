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
    const randomValues = [0, 0.17, 0.23, 0.41]
    let randomIndex = 0

    vi.spyOn(Math, 'random').mockImplementation(() => {
      const value = randomValues[randomIndex % randomValues.length]
      randomIndex += 1
      return value
    })

    global.fetch = vi.fn(async (url, options = {}) => {
      if (url === '/api/players/Alex' && (!options.method || options.method === 'GET')) {
        return createJsonResponse({
          player: {
            name: 'Alex',
            wins: 2,
            losses: 1,
            gamesPlayed: 3,
            winPercentage: 67,
          },
        })
      }

      if (url === '/api/players/Maya' && (!options.method || options.method === 'GET')) {
        return createJsonResponse({ error: 'Player not found' }, 404)
      }

      if (url === '/api/players' && options.method === 'POST') {
        return createJsonResponse({
          player: {
            name: 'Maya',
            wins: 0,
            losses: 0,
            gamesPlayed: 0,
            winPercentage: 0,
          },
        }, 201)
      }

      if (url === '/api/players/Maya' && options.method === 'PUT') {
        return createJsonResponse({
          player: {
            name: 'Maya',
            wins: 1,
            losses: 0,
            gamesPlayed: 1,
            winPercentage: 100,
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

  it('logs in an existing player and shows their stats on the home screen', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.type(screen.getByLabelText(/player name/i), 'Alex')
    await user.click(screen.getByRole('button', { name: /log in/i }))

    expect(await screen.findByText(/welcome back, alex!/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /log in/i })).not.toBeInTheDocument()
    expect(screen.getByText(/win percentage:/i).parentElement).toHaveTextContent(/67\s*%/)
  })

  it('updates stats locally after a win and sends a put request', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.type(screen.getByLabelText(/player name/i), 'Maya')
    await user.click(screen.getByRole('button', { name: /log in/i }))
    await screen.findByText(/welcome, maya!/i)

    await user.click(screen.getByRole('button', { name: /start game/i }))

    for (const letter of ['J', 'A', 'V', 'S', 'C', 'R', 'I', 'P', 'T']) {
      await user.click(screen.getByRole('button', { name: new RegExp(`guess ${letter}`, 'i') }))
    }

    expect(await screen.findByText(/winner!/i)).toBeInTheDocument()
    expect(screen.getByText(/wins:/i).parentElement).toHaveTextContent('1')
    expect(screen.getByText(/win percentage:/i).parentElement).toHaveTextContent(/100\s*%/)

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        '/api/players/Maya',
        expect.objectContaining({
          method: 'PUT',
        }),
      )
    })
  })
})
