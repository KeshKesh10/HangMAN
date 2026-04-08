import { useMemo, useState } from 'react'
import './App.css'
import WordDisplay from './components/WordDisplay'
import Keyboard from './components/Keyboard'
import ChosenLetters from './components/ChosenLetters'
import StartScreen from './components/StartScreen'
import EndScreen from './components/EndScreen'
import PlayerStats from './components/PlayerStats'
import { createPlayer, getPlayer, updatePlayerStats } from './api/playerApi'

const MAX_WRONG_GUESSES = 5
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
  const [currentPlayer, setCurrentPlayer] = useState(null)
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [isLoadingPlayer, setIsLoadingPlayer] = useState(false)
  const [playerMessage, setPlayerMessage] = useState(
    'Log in to track your wins, losses, and win percentage.',
  )
  const [playerError, setPlayerError] = useState('')

  const hangmanImage = useMemo(() => `/hangman/hangman-${wrongGuesses}.svg`, [wrongGuesses])

  const savePlayerStats = async (playerData) => {
    try {
      const savedPlayer = await updatePlayerStats(playerData.name, playerData)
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

    if (!name) {
      setPlayerError('Please enter your name before logging in.')
      return
    }

    setIsLoadingPlayer(true)
    setPlayerError('')

    try {
      let player = null

      // try to find the player first, if not then make a new one
      try {
        player = await getPlayer(name)
        setPlayerMessage(`Welcome back, ${player.name}!`)
      } catch (error) {
        if (error.status === 404) {
          player = await createPlayer(name)
          setPlayerMessage(`Welcome, ${player.name}!`)
        } else {
          throw error
        }
      }

      setCurrentPlayer(player)
      setPlayerName(player.name)
      setIsLoggedIn(true)
    } catch (error) {
      setPlayerError(error.message || 'Unable to connect to the player service.')
    } finally {
      setIsLoadingPlayer(false)
    }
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
          onPlayerNameChange={setPlayerName}
          playerName={playerName}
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

      <button onClick={() => startNewGame('game')} className="new-game-button">
        New Game
      </button>
    </main>
  )
}

export default App
