function PlayerStats({ player, title = 'Current player' }) {
  if (!player) {
    return null
  }

  return (
    <section className="player-card" aria-label="Player statistics">
      <h2>{title}</h2>
      <div className="player-stats-grid">
        <p>
          <strong>Name:</strong> {player.name}
        </p>
        <p>
          <strong>Wins:</strong> {player.wins}
        </p>
        <p>
          <strong>Losses:</strong> {player.losses}
        </p>
        <p>
          <strong>Win percentage:</strong> {player.winPercentage}%
        </p>
      </div>
    </section>
  )
}

export default PlayerStats
