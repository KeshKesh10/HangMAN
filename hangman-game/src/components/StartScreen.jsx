import PlayerStats from './PlayerStats'

function StartScreen({
  onStart,
  onLogin,
  onSignup,
  onLogout,
  onRename,
  onPlayerNameChange,
  onPlayerPinChange,
  onRenameNameChange,
  playerName,
  playerPin,
  renameName,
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
          <>
            <label htmlFor="player-pin" className="player-label">
              PIN
            </label>
            <input
              id="player-pin"
              className="player-input"
              value={playerPin}
              onChange={(event) => onPlayerPinChange(event.target.value)}
              placeholder="Create or enter PIN"
              type="password"
              disabled={isLoading}
            />

            <div className="auth-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={onLogin}
                disabled={isLoading}
              >
                {isLoading ? 'Logging In...' : 'Log In'}
              </button>
              <button
                type="button"
                className="secondary-button outline"
                onClick={onSignup}
                disabled={isLoading}
              >
                {isLoading ? 'Creating...' : 'Sign Up'}
              </button>
            </div>
          </>
        ) : (
          <>
            <label htmlFor="rename-name" className="player-label">
              Change display name
            </label>
            <input
              id="rename-name"
              className="player-input"
              value={renameName}
              onChange={(event) => onRenameNameChange(event.target.value)}
              placeholder="New display name"
              disabled={isLoading}
            />
            <div className="auth-actions">
              <button type="button" className="secondary-button" onClick={onRename} disabled={isLoading}>
                Change Name
              </button>
              <button
                type="button"
                className="secondary-button outline"
                onClick={onLogout}
                disabled={isLoading}
              >
                Logout
              </button>
            </div>
          </>
        )}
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
