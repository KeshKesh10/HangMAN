import { useEffect, useMemo, useState } from 'react'
import './App.css'
import WordDisplay from './components/WordDisplay'
import Keyboard from './components/Keyboard'
import ChosenLetters from './components/ChosenLetters'
import StartScreen from './components/StartScreen'
import EndScreen from './components/EndScreen'
import PlayerStats from './components/PlayerStats'
import { getPlayer, logIn, renamePlayer, signUp, updatePlayerStats } from './api/playerApi'

const MAX_WRONG_GUESSES = 5
const PLAYER_SESSION_KEY = 'hangmanPlayerId'
const WORDS = [
  'REACT',
  'COMPONENT',
  'JAVASCRIPT',
  'FUNCTION',
  'STATE',
  'PROPS',
  'DOCKER',
  'VITE',
  'KESH',
  'FULLSTACK',
  'MOREHOUSE',
  'SOFTWAREENGINEER',
]

function getRandomWord(previousWord) {
  if (WORDS.length === 1) return WORDS[0]

  let word = WORDS[Math.floor(Math.random() * WORDS.length)]
  while (word === previousWord) {
    word = WORDS[Math.floor(Math.random() * WORDS.length)]
  }

  return word
}

function App() {
  const [screen, setScreen] = useState('start')
  const [targetWord, setTargetWord] = useState(() => getRandomWord())
  const [guessedLetters, setGuessedLetters] = useState([])
  const [wrongGuesses, setWrongGuesses] = useState(0)
  const [gameStatus, setGameStatus] = useState('playing')
  const [playerName, setPlayerName] = useState('')
  const [playerPin, setPlayerPin] = useState('')
  const [renameName, setRenameName] = useState('')
  const [currentPlayer, setCurrentPlayer] = useState(null)
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [isLoadingPlayer, setIsLoadingPlayer] = useState(false)
  const [playerMessage, setPlayerMessage] = useState(
    'Log in to track your wins, losses, and win percentage.',
  )
  const [playerError, setPlayerError] = useState('')

  const hangmanImage = useMemo(() => `/hangman/hangman-${wrongGuesses}.svg`, [wrongGuesses])

  useEffect(() => {
    const restoreSession = async () => {
      const storedPlayerId = window.localStorage.getItem(PLAYER_SESSION_KEY)

      if (!storedPlayerId) {
        return
      }

      setIsLoadingPlayer(true)

      try {
        const player = await getPlayer(storedPlayerId)
        setCurrentPlayer(player)
        setPlayerName(player.name)
        setRenameName(player.name)
        setPlayerMessage(`Welcome back, ${player.name}!`)
        setIsLoggedIn(true)
      } catch {
        window.localStorage.removeItem(PLAYER_SESSION_KEY)
      } finally {
        setIsLoadingPlayer(false)
      }
    }

    void restoreSession()
  }, [])

  const savePlayerStats = async (playerData) => {
    try {
      const savedPlayer = await updatePlayerStats(playerData.id, playerData)
      setCurrentPlayer(savedPlayer)
    } catch (error) {
      setPlayerError(error.message || 'Unable to save player stats right now.')
    }
  }

  const endGame = (status) => {
    setGameStatus(status)

    if (currentPlayer) {
      const wins = currentPlayer.wins + (status === 'won' ? 1 : 0)
      const losses = currentPlayer.losses + (status === 'lost' ? 1 : 0)
      const totalGames = wins + losses

      const updatedPlayer = {
        ...currentPlayer,
        wins,
        losses,
        gamesPlayed: totalGames,
        winPercentage: totalGames ? Math.round((wins / totalGames) * 100) : 0,
      }

      // update the page first, then save it to the API
      setCurrentPlayer(updatedPlayer)
      setPlayerMessage(
        status === 'won'
          ? `${updatedPlayer.name} won this round!`
          : `${updatedPlayer.name} lost this round.`,
      )

      void savePlayerStats(updatedPlayer)
    }

    setScreen('result')
  }

  const handleGuess = (letter) => {
    if (screen !== 'game' || gameStatus !== 'playing' || guessedLetters.includes(letter)) {
      return
    }

    const updatedLetters = [...guessedLetters, letter]
    setGuessedLetters(updatedLetters)

    if (!targetWord.includes(letter)) {
      const nextWrong = wrongGuesses + 1
      setWrongGuesses(nextWrong)

      if (nextWrong >= MAX_WRONG_GUESSES) {
        endGame('lost')
      }
      return
    }

    const hasWon = targetWord.split('').every((item) => updatedLetters.includes(item))

    if (hasWon) {
      endGame('won')
    }
  }

  const handleLogin = async () => {
    const name = playerName.trim()
    const pin = playerPin.trim()

    if (!name) {
      setPlayerError('Please enter your name before logging in.')
      return
    }

    if (!pin) {
      setPlayerError('Please enter your PIN before logging in.')
      return
    }

    setIsLoadingPlayer(true)
    setPlayerError('')

    try {
      const player = await logIn(name, pin)
      window.localStorage.setItem(PLAYER_SESSION_KEY, player.id)

      setPlayerMessage(`Welcome back, ${player.name}!`)

      setCurrentPlayer(player)
      setPlayerName(player.name)
      setRenameName(player.name)
      setIsLoggedIn(true)
    } catch (error) {
      setPlayerError(error.message || 'Unable to connect to the player service.')
    } finally {
      setIsLoadingPlayer(false)
    }
  }

  const handleSignup = async () => {
    const name = playerName.trim()
    const pin = playerPin.trim()

    if (!name) {
      setPlayerError('Please enter your name before signing up.')
      return
    }

    if (!pin) {
      setPlayerError('Please enter your PIN before signing up.')
      return
    }

    setIsLoadingPlayer(true)
    setPlayerError('')

    try {
      const player = await signUp(name, pin)
      window.localStorage.setItem(PLAYER_SESSION_KEY, player.id)

      setCurrentPlayer(player)
      setPlayerName(player.name)
      setRenameName(player.name)
      setPlayerMessage(`Welcome, ${player.name}! Account created.`)
      setIsLoggedIn(true)
    } catch (error) {
      setPlayerError(error.message || 'Unable to create account right now.')
    } finally {
      setIsLoadingPlayer(false)
    }
  }

  const handleRename = async () => {
    const name = renameName.trim()

    if (!currentPlayer) {
      setPlayerError('You must be logged in to change your name.')
      return
    }

    if (!name) {
      setPlayerError('Please enter a new name.')
      return
    }

    setIsLoadingPlayer(true)
    setPlayerError('')

    try {
      const player = await renamePlayer(currentPlayer.id, name)
      setCurrentPlayer(player)
      setPlayerName(player.name)
      setRenameName(player.name)
      setPlayerMessage(`Name updated. You are now ${player.name}.`)
    } catch (error) {
      setPlayerError(error.message || 'Unable to change name right now.')
    } finally {
      setIsLoadingPlayer(false)
    }
  }

  const handleLogout = () => {
    window.localStorage.removeItem(PLAYER_SESSION_KEY)
    setCurrentPlayer(null)
    setPlayerName('')
    setPlayerPin('')
    setRenameName('')
    setIsLoggedIn(false)
    setPlayerError('')
    setPlayerMessage('Log in or sign up to track your wins, losses, and win percentage.')
    setScreen('start')
  }

  const startNewGame = (nextScreen = 'game') => {
    setTargetWord((oldWord) => getRandomWord(oldWord))
    setGuessedLetters([])
    setWrongGuesses(0)
    setGameStatus('playing')
    setPlayerError('')
    setScreen(nextScreen)
  }

  if (screen === 'start') {
    return (
      <main className="game-container">
        <StartScreen
          onStart={() => startNewGame('game')}
          onLogin={handleLogin}
          onSignup={handleSignup}
          onLogout={handleLogout}
          onRename={handleRename}
          onPlayerNameChange={setPlayerName}
          onPlayerPinChange={setPlayerPin}
          onRenameNameChange={setRenameName}
          playerName={playerName}
          playerPin={playerPin}
          renameName={renameName}
          player={currentPlayer}
          isLoggedIn={isLoggedIn}
          isLoading={isLoadingPlayer}
          statusMessage={playerMessage}
          errorMessage={playerError}
        />
      </main>
    )
  }

  if (screen === 'result') {
    return (
      <main className="game-container">
        <EndScreen
          status={gameStatus}
          word={targetWord}
          player={currentPlayer}
          errorMessage={playerError}
          onPlayAgain={() => startNewGame('game')}
          onLogout={handleLogout}
        />
      </main>
    )
  }

  return (
    <main className="game-container">
      <h1>Hangman Game</h1>
      <p className="helper-text">{playerMessage}</p>
      {playerError ? <p className="error-text">{playerError}</p> : null}
      <PlayerStats player={currentPlayer} title="Current player" />
      <button onClick={handleLogout} className="secondary-button outline" type="button">
        Logout
      </button>

      <div className="game-layout">
        <div>
          <div className="status-panel">
            <img
              src={hangmanImage}
              alt={`Hangman stage ${wrongGuesses}`}
              className="hangman-image"
            />
            <p>
              Lives remaining: <strong>{MAX_WRONG_GUESSES - wrongGuesses}</strong>
            </p>
          </div>

          <WordDisplay word={targetWord} guessedLetters={guessedLetters} />

          <Keyboard
            guessedLetters={guessedLetters}
            onGuess={handleGuess}
            disabled={gameStatus !== 'playing'}
          />
        </div>

        <ChosenLetters guessedLetters={guessedLetters} />
      </div>

      <button onClick={() => startNewGame('game')} className="new-game-button" type="button">
        New Game
      </button>
    </main>
  )
}

export default App
