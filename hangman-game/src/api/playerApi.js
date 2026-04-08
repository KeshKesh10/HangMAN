async function readJson(response) {
  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    const error = new Error(data.error ?? 'Request failed.')
    error.status = response.status
    throw error
  }

  return data
}

export async function getPlayer(name) {
  const response = await fetch(`/api/players/${encodeURIComponent(name)}`)
  const data = await readJson(response)
  return data.player
}

export async function createPlayer(name) {
  const response = await fetch('/api/players', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ name }),
  })

  const data = await readJson(response)
  return data.player
}

export async function updatePlayerStats(name, stats) {
  const response = await fetch(`/api/players/${encodeURIComponent(name)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      wins: stats.wins,
      losses: stats.losses,
    }),
  })

  const data = await readJson(response)
  return data.player
}
