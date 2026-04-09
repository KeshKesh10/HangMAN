import PlayerStats from './PlayerStats'

function StartScreen({
  onStart,
  onLogin,
  onPlayerNameChange,
  playerName,
  player,
  isLoggedIn,
  isLoading,
  statusMessage,
  errorMessage,
}) {
  return (
    <section className="screen-card" aria-label="Start screen">
      <h1>Hangman Game</h1>
      <p>Guess the word before you run out of 5 lives.</p>

      <div className="player-login-form">
        <label htmlFor="player-name" className="player-label">
          Player name
        </label>
        <input
          id="player-name"
          className="player-input"
          value={playerName}
          onChange={(event) => onPlayerNameChange(event.target.value)}
          placeholder="Enter your name"
          disabled={isLoggedIn || isLoading}
        />
        {!isLoggedIn ? (
          <button type="button" className="secondary-button" onClick={onLogin} disabled={isLoading}>
            {isLoading ? 'Logging In...' : 'Log In'}
          </button>
        ) : null}
      </div>

      <p className="helper-text">{statusMessage}</p>
      {errorMessage ? <p className="error-text">{errorMessage}</p> : null}

      <PlayerStats player={player} title="Player stats" />

      <button className="new-game-button" onClick={onStart} disabled={!isLoggedIn || isLoading}>
        Start Game
      </button>
    </section>
  )
}

export default StartScreen
