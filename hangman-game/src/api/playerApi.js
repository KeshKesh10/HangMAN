async function readJson(response) {
  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    const error = new Error(data.error ?? 'Request failed.')
    error.status = response.status
    throw error
  }

  return data
}

export async function getPlayer(playerId) {
  const response = await fetch(`/api/players/${encodeURIComponent(playerId)}`)
  const data = await readJson(response)
  return data.player
}

export async function signUp(name, pin) {
  const response = await fetch('/api/auth/signup', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ name, pin }),
  })

  const data = await readJson(response)
  return data.player
}

export async function logIn(name, pin) {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ name, pin }),
  })

  const data = await readJson(response)
  return data.player
}

export async function renamePlayer(playerId, name) {
  const response = await fetch(`/api/players/${encodeURIComponent(playerId)}/name`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ name }),
  })

  const data = await readJson(response)
  return data.player
}

export async function updatePlayerStats(playerId, stats) {
  const response = await fetch(`/api/players/${encodeURIComponent(playerId)}`, {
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
