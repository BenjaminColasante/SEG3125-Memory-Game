import { useEffect, useRef, useState } from 'react'
import { Alert, Badge, Button, ButtonGroup, Col, Container, Form, Row, Stack } from 'react-bootstrap'
import './App.css'

const difficulties = [
  {
    id: 'beginner',
    label: 'Beginner',
    gridSize: 3,
    startLength: 3,
    speed: 760,
    lives: 3,
    description: '3x3 grid, slow trail, three lives',
  },
  {
    id: 'intermediate',
    label: 'Intermediate',
    gridSize: 4,
    startLength: 4,
    speed: 560,
    lives: 2,
    description: '4x4 grid, moderate trail, two lives',
  },
  {
    id: 'advanced',
    label: 'Advanced',
    gridSize: 5,
    startLength: 5,
    speed: 390,
    lives: 1,
    description: '5x5 grid, fast trail, one life',
  },
]

const themes = [
  {
    id: 'aurora',
    label: 'Aurora',
    className: 'theme-aurora',
    swatches: ['#26547c', '#06d6a0', '#ffd166'],
  },
  {
    id: 'sunset',
    label: 'Sunset',
    className: 'theme-sunset',
    swatches: ['#7b2cbf', '#ff6b6b', '#ffd166'],
  },
  {
    id: 'forest',
    label: 'Forest',
    className: 'theme-forest',
    swatches: ['#315c48', '#f3c969', '#fffdf7'],
  },
]

const modes = [
  {
    id: 'lives',
    label: 'Lives',
    description: 'A miss costs one life. Continue until lives run out.',
  },
  {
    id: 'sudden',
    label: 'Sudden round',
    description: 'A miss ends the round immediately and resets the trail.',
  },
]

const setupMessage = 'Configure your run, then start the trail.'

function makeTrail(length, tileCount) {
  const newTrail = []

  for (let i = 0; i < length; i += 1) {
    newTrail.push(Math.floor(Math.random() * tileCount))
  }

  return newTrail
}

function playSound(soundIsOn, frequency, duration = 120) {
  if (!soundIsOn) {
    return
  }

  const AudioContext = window.AudioContext || window.webkitAudioContext

  if (!AudioContext) {
    return
  }

  const context = new AudioContext()
  const oscillator = context.createOscillator()
  const gain = context.createGain()

  oscillator.frequency.value = frequency
  oscillator.type = 'sine'
  gain.gain.setValueAtTime(0.08, context.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration / 1000)

  oscillator.connect(gain)
  gain.connect(context.destination)
  oscillator.start()
  oscillator.stop(context.currentTime + duration / 1000)
}

function App() {
  const [difficultyId, setDifficultyId] = useState('beginner')
  const [themeId, setThemeId] = useState('aurora')
  const [soundIsOn, setSoundIsOn] = useState(true)
  const [mode, setMode] = useState('lives')
  const [gameState, setGameState] = useState('setup')
  const [setupPage, setSetupPage] = useState('settings')

  const [round, setRound] = useState(1)
  const [score, setScore] = useState(0)
  const [bestScore, setBestScore] = useState(0)
  const [lives, setLives] = useState(3)
  const [trail, setTrail] = useState([])
  const [playerIndex, setPlayerIndex] = useState(0)
  const [activeTile, setActiveTile] = useState(null)
  const [tileFeedback, setTileFeedback] = useState({})
  const [message, setMessage] = useState(setupMessage)

  const timerList = useRef([])

  const difficulty = difficulties.find((item) => item.id === difficultyId)
  const theme = themes.find((item) => item.id === themeId)
  const tileCount = difficulty.gridSize * difficulty.gridSize
  const boardIsLocked = gameState !== 'input'
  const showSetupScreen = gameState === 'setup'
  let messageTitle = 'Status'
  let messageStyle = ''

  if (gameState === 'preview') {
    messageTitle = 'Watch'
    messageStyle = 'message-watch'
  } else if (gameState === 'input') {
    messageTitle = 'Your turn'
    messageStyle = 'message-turn'
  } else if (gameState === 'success') {
    messageTitle = 'Nice work'
    messageStyle = 'message-success'
  }

  if (message.startsWith('Wrong')) {
    messageTitle = 'Careful'
    messageStyle = 'message-warning'
  }

  const tileNumbers = []
  for (let i = 0; i < tileCount; i += 1) {
    tileNumbers.push(i)
  }

  useEffect(() => {
    return () => {
      timerList.current.forEach((timer) => clearTimeout(timer))
      timerList.current = []
    }
  }, [])

  function addTimer(callback, delay) {
    const timer = setTimeout(callback, delay)
    timerList.current.push(timer)
  }

  function clearAllTimers() {
    timerList.current.forEach((timer) => clearTimeout(timer))
    timerList.current = []
  }

  function changeDifficulty(newDifficultyId) {
    const newDifficulty = difficulties.find((item) => item.id === newDifficultyId)

    setDifficultyId(newDifficultyId)
    setLives(newDifficulty.lives)
  }

  function startGame() {
    clearAllTimers()

    const firstTrail = makeTrail(difficulty.startLength, tileCount)

    setRound(1)
    setScore(0)
    setLives(difficulty.lives)
    setTrail(firstTrail)
    setPlayerIndex(0)
    setActiveTile(null)
    setTileFeedback({})

    showTrail(firstTrail, 1)
  }

  function showTrail(trailToShow, roundNumber) {
    clearAllTimers()

    setGameState('preview')
    setPlayerIndex(0)
    setActiveTile(null)
    setTileFeedback({})
    setMessage(`Round ${roundNumber}: watch the trail.`)

    trailToShow.forEach((tile, index) => {
      const showTime = 500 + index * difficulty.speed
      const hideTime = showTime + Math.max(180, difficulty.speed * 0.55)

      addTimer(() => {
        setActiveTile(tile)
        playSound(soundIsOn, 440 + (tile % difficulty.gridSize) * 42)
      }, showTime)

      addTimer(() => {
        setActiveTile(null)
      }, hideTime)
    })

    addTimer(() => {
      setGameState('input')
      setMessage('Repeat the trail in order.')
    }, 800 + trailToShow.length * difficulty.speed)
  }

  function showTileFeedback(tile, feedback) {
    setTileFeedback({ [tile]: feedback })

    addTimer(() => {
      setTileFeedback({})
    }, 260)
  }

  function gameOver(gameOverMessage) {
    clearAllTimers()
    setGameState('gameOver')
    setActiveTile(null)
    setBestScore((currentBestScore) => Math.max(currentBestScore, score))
    setMessage(gameOverMessage)
  }

  function restartAfterMiss(newLives) {
    const newTrail = makeTrail(difficulty.startLength, tileCount)

    setRound(1)
    setScore(0)
    setLives(newLives)
    setTrail(newTrail)
    setPlayerIndex(0)

    addTimer(() => {
      showTrail(newTrail, 1)
    }, 650)
  }

  function handleWrongTile(tile) {
    playSound(soundIsOn, 160, 180)
    showTileFeedback(tile, 'wrong')

    if (mode === 'sudden') {
      setMessage('Wrong tile. Sudden round resets the trail.')
      restartAfterMiss(difficulty.lives)
      return
    }

    const newLives = lives - 1
    setLives(newLives)

    if (newLives <= 0) {
      gameOver('No lives left. Start a new trail when ready.')
      return
    }

    setMessage(`Wrong tile. ${newLives} ${newLives === 1 ? 'life' : 'lives'} left.`)
    restartAfterMiss(newLives)
  }

  function handleCorrectTile(tile) {
    playSound(soundIsOn, 620 + playerIndex * 18)
    showTileFeedback(tile, 'correct')

    const nextPlayerIndex = playerIndex + 1
    setPlayerIndex(nextPlayerIndex)

    if (nextPlayerIndex < trail.length) {
      setMessage(`${nextPlayerIndex} of ${trail.length} positions matched.`)
      return
    }

    finishRound()
  }

  function finishRound() {
    const nextScore = score + trail.length
    const nextRound = round + 1
    const nextTrail = [...trail, makeTrail(1, tileCount)[0]]

    setScore(nextScore)
    setBestScore((currentBestScore) => Math.max(currentBestScore, nextScore))
    setGameState('success')
    setMessage('Trail complete. One more tile is being added.')
    playSound(soundIsOn, 820, 180)

    addTimer(() => {
      setRound(nextRound)
      setTrail(nextTrail)
      showTrail(nextTrail, nextRound)
    }, 900)
  }

  function handleTileClick(tile) {
    if (boardIsLocked) {
      return
    }

    if (tile === trail[playerIndex]) {
      handleCorrectTile(tile)
    } else {
      handleWrongTile(tile)
    }
  }

  function returnToSetup() {
    clearAllTimers()
    setGameState('setup')
    setSetupPage('settings')
    setTrail([])
    setPlayerIndex(0)
    setActiveTile(null)
    setTileFeedback({})
    setMessage(setupMessage)
  }

  function exitGame() {
    clearAllTimers()
    setBestScore((currentBestScore) => Math.max(currentBestScore, score))
    setGameState('setup')
    setSetupPage('settings')
    setTrail([])
    setPlayerIndex(0)
    setActiveTile(null)
    setTileFeedback({})
    setMessage(setupMessage)
  }

  return (
    <main className={`memory-app ${theme.className}`}>
      <Container fluid="lg" className="py-4 py-lg-5">
        {showSetupScreen ? (
          <Row className="justify-content-center">
            <Col lg={10} xl={9}>
              <section className="control-panel" aria-labelledby="game-title">
                <Badge bg="light" text="dark" className="mb-3">
                  Sequence memory
                </Badge>
                <h1 id="game-title">Trail Tracker</h1>
                <p className="lead-copy">
                  Watch the lit path, then tap the same positions in the same order.
                </p>

                <ButtonGroup className="setup-page-switch" aria-label="Setup pages">
                  <Button
                    type="button"
                    variant={setupPage === 'settings' ? 'primary' : 'outline-light'}
                    onClick={() => setSetupPage('settings')}
                  >
                    Settings
                  </Button>
                  <Button
                    type="button"
                    variant={setupPage === 'instructions' ? 'primary' : 'outline-light'}
                    onClick={() => setSetupPage('instructions')}
                  >
                    How to play
                  </Button>
                </ButtonGroup>

                {setupPage === 'instructions' ? (
                  <section className="instructions-panel" aria-labelledby="instructions-title">
                    <h2 id="instructions-title">How to play</h2>
                    <ol className="instruction-steps">
                      <li>Choose a difficulty, visual theme, miss rule, and sound setting.</li>
                      <li>Press Start game and watch the tiles light up one at a time.</li>
                      <li>Select the same tiles in the same order after the trail disappears.</li>
                      <li>Finish a round to add one more tile to the next trail.</li>
                    </ol>
                    <div className="instruction-notes">
                      <div className="instruction-note">
                        <strong>Lives mode</strong>
                        <span>A wrong tile costs one life and restarts the trail.</span>
                      </div>
                      <div className="instruction-note">
                        <strong>Sudden round</strong>
                        <span>A wrong tile immediately resets the round.</span>
                      </div>
                    </div>
                  </section>
                ) : (
                  <>
                    <Form className="settings">
                      <Form.Group className="mb-4" controlId="difficulty">
                        <Form.Label>Difficulty</Form.Label>
                        <div className="difficulty-options">
                          {difficulties.map((option) => (
                            <Button
                              key={option.id}
                              type="button"
                              variant={difficultyId === option.id ? 'primary' : 'outline-light'}
                              className="choice-button"
                              onClick={() => changeDifficulty(option.id)}
                            >
                              <span>{option.label}</span>
                              <small>{option.description}</small>
                            </Button>
                          ))}
                        </div>
                      </Form.Group>

                      <Form.Group className="theme-setting mb-4" controlId="theme">
                        <Form.Label>Visual theme</Form.Label>
                        <ButtonGroup className="theme-picker" aria-label="Visual theme">
                          {themes.map((option) => (
                            <Button
                              key={option.id}
                              type="button"
                              variant={themeId === option.id ? 'primary' : 'outline-light'}
                              onClick={() => setThemeId(option.id)}
                            >
                              <span className="swatches" aria-hidden="true">
                                {option.swatches.map((color) => (
                                  <span key={color} style={{ backgroundColor: color }} />
                                ))}
                              </span>
                              {option.label}
                            </Button>
                          ))}
                        </ButtonGroup>
                      </Form.Group>

                      <Form.Group controlId="mode">
                        <Form.Label>Miss rule</Form.Label>
                        <div className="mode-options">
                          {modes.map((option) => (
                            <Form.Check
                              key={option.id}
                              type="radio"
                              name="mode"
                              id={`mode-${option.id}`}
                              label={
                                <span>
                                  <strong>{option.label}</strong>
                                  <small>{option.description}</small>
                                </span>
                              }
                              checked={mode === option.id}
                              onChange={() => setMode(option.id)}
                            />
                          ))}
                        </div>
                      </Form.Group>

                      <div className="sound-setting mt-4">
                        <Form.Check
                          type="switch"
                          id="sound"
                          label="Sound feedback"
                          checked={soundIsOn}
                          onChange={(event) => setSoundIsOn(event.target.checked)}
                        />
                      </div>
                    </Form>

                    <Button type="button" size="lg" className="mt-4 w-100" onClick={startGame}>
                      Start game
                    </Button>
                  </>
                )}
              </section>
            </Col>
          </Row>
        ) : (
          <Row className="justify-content-center">
            <Col xl={9}>
              <section className="game-stage" aria-label="Trail Tracker board">
                {gameState !== 'gameOver' && (
                  <>
                    <div className="game-top-bar">
                      <div className="status-bar">
                        <div className="status-item">
                          <span className="stat-label">Round</span>
                          <strong>{round}</strong>
                        </div>
                        <div className="status-item">
                          <span className="stat-label">Trail</span>
                          <strong>{trail.length || difficulty.startLength}</strong>
                        </div>
                        <div className="status-item">
                          <span className="stat-label">Lives</span>
                          <strong>{mode === 'sudden' ? 'Round' : lives}</strong>
                        </div>
                        <div className="status-item">
                          <span className="stat-label">Best</span>
                          <strong>{bestScore}</strong>
                        </div>
                      </div>
                      <Button type="button" variant="outline-light" onClick={exitGame}>
                        Exit
                      </Button>
                    </div>

                    <Alert className={`game-message ${messageStyle}`} variant="light">
                      <span>{messageTitle}</span>
                      <strong>{message}</strong>
                    </Alert>

                    <div
                      className="trail-board"
                      style={{ '--grid-size': difficulty.gridSize }}
                      aria-disabled={boardIsLocked}
                    >
                      {tileNumbers.map((tile) => {
                        const tileIsActive = activeTile === tile
                        const feedback = tileFeedback[tile]
                        let tileClass = 'trail-tile'

                        if (tileIsActive) {
                          tileClass += ' is-active'
                        }

                        if (feedback) {
                          tileClass += ` is-${feedback}`
                        }

                        return (
                          <button
                            key={tile}
                            type="button"
                            className={tileClass}
                            disabled={boardIsLocked}
                            aria-label={`Tile ${tile + 1}`}
                            onClick={() => handleTileClick(tile)}
                          >
                            <span>{tile + 1}</span>
                          </button>
                        )
                      })}
                    </div>

                  </>
                )}

                {gameState === 'gameOver' && (
                  <section className="result-panel" aria-labelledby="result-title">
                    <h2 id="result-title">Game Over</h2>
                    <p className="result-message">{message}</p>
                    <div className="result-summary">
                      <div className="result-box">
                        <span>Final score</span>
                        <strong>{score}</strong>
                      </div>
                      <div className="result-box">
                        <span>Best score</span>
                        <strong>{bestScore}</strong>
                      </div>
                      <div className="result-box">
                        <span>Reached round</span>
                        <strong>{round}</strong>
                      </div>
                    </div>
                    <div className="run-details">
                      <span className="run-details-title">Run details</span>
                      <div className="run-summary">
                        <div className="run-item run-item-first">
                          <span>Difficulty</span>
                          <strong>{difficulty.label}</strong>
                        </div>
                        <div className="run-item run-item-border">
                          <span>Mode</span>
                          <strong>{mode === 'lives' ? 'Lives' : 'Sudden round'}</strong>
                        </div>
                        <div className="run-item run-item-border">
                          <span>Longest trail</span>
                          <strong>{trail.length}</strong>
                        </div>
                      </div>
                    </div>
                    <Stack direction="horizontal" gap={2} className="result-buttons">
                      <Button type="button" onClick={startGame}>
                        Play again
                      </Button>
                      <Button type="button" variant="outline-light" onClick={returnToSetup}>
                        Change settings
                      </Button>
                    </Stack>
                  </section>
                )}
              </section>
            </Col>
          </Row>
        )}
      </Container>
    </main>
  )
}

export default App
