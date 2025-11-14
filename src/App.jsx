import React, { useEffect, useMemo, useRef, useState } from 'react'

const GRID_SIZE = 20
const CELL_SIZE = 20 // px
const BOARD_SIZE = GRID_SIZE * CELL_SIZE // 400px

const INITIAL_SNAKE = [
  { x: 8, y: 10 },
  { x: 7, y: 10 },
  { x: 6, y: 10 },
]

const INITIAL_DIRECTION = { x: 1, y: 0 } // moving right

function getRandomFoodPosition(excludedCells) {
  while (true) {
    const x = Math.floor(Math.random() * GRID_SIZE)
    const y = Math.floor(Math.random() * GRID_SIZE)
    if (!excludedCells.some((c) => c.x === x && c.y === y)) {
      return { x, y }
    }
  }
}

function useKeyboardDirection(setDirection) {
  const lastDirectionRef = useRef(INITIAL_DIRECTION)

  useEffect(() => {
    function handleKeyDown(e) {
      const key = e.key.toLowerCase()
      let next = lastDirectionRef.current
      if (key === 'arrowup' || key === 'w') next = { x: 0, y: -1 }
      if (key === 'arrowdown' || key === 's') next = { x: 0, y: 1 }
      if (key === 'arrowleft' || key === 'a') next = { x: -1, y: 0 }
      if (key === 'arrowright' || key === 'd') next = { x: 1, y: 0 }

      // prevent reversing into itself (no 180 turns)
      setDirection((prev) => {
        if (prev.x + next.x === 0 && prev.y + next.y === 0) return prev
        lastDirectionRef.current = next
        return next
      })
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [setDirection])
}

export default function App() {
  const canvasRef = useRef(null)
  const [snake, setSnake] = useState(INITIAL_SNAKE)
  const [direction, setDirection] = useState(INITIAL_DIRECTION)
  const [food, setFood] = useState(() => getRandomFoodPosition(INITIAL_SNAKE))
  const [score, setScore] = useState(0)
  const [highScore, setHighScore] = useState(() => Number(localStorage.getItem('highScore') || 0))
  const [isPaused, setIsPaused] = useState(true)
  const [isGameOver, setIsGameOver] = useState(false)
  const [speedMs, setSpeedMs] = useState(120)

  useKeyboardDirection(setDirection)

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = '#111827' // slate-900
    ctx.fillRect(0, 0, BOARD_SIZE, BOARD_SIZE)

    // draw grid (subtle)
    ctx.strokeStyle = 'rgba(255,255,255,0.06)'
    for (let i = 0; i <= GRID_SIZE; i++) {
      ctx.beginPath()
      ctx.moveTo(i * CELL_SIZE, 0)
      ctx.lineTo(i * CELL_SIZE, BOARD_SIZE)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(0, i * CELL_SIZE)
      ctx.lineTo(BOARD_SIZE, i * CELL_SIZE)
      ctx.stroke()
    }

    // draw food
    ctx.fillStyle = '#ef4444' // red-500
    ctx.fillRect(food.x * CELL_SIZE, food.y * CELL_SIZE, CELL_SIZE, CELL_SIZE)

    // draw snake
    snake.forEach((segment, idx) => {
      ctx.fillStyle = idx === 0 ? '#22c55e' : '#10b981' // head brighter
      ctx.fillRect(segment.x * CELL_SIZE, segment.y * CELL_SIZE, CELL_SIZE, CELL_SIZE)
    })

    if (isGameOver) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'
      ctx.fillRect(0, 0, BOARD_SIZE, BOARD_SIZE)
      ctx.fillStyle = '#fff'
      ctx.font = 'bold 28px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('Game Over', BOARD_SIZE / 2, BOARD_SIZE / 2 - 10)
      ctx.font = '16px system-ui, sans-serif'
      ctx.fillText('Press Reset to play again', BOARD_SIZE / 2, BOARD_SIZE / 2 + 20)
    }
  }, [snake, food, isGameOver])

  useEffect(() => {
    if (isPaused || isGameOver) return
    const interval = setInterval(() => {
      setSnake((currentSnake) => {
        const head = currentSnake[0]
        const newHead = { x: head.x + direction.x, y: head.y + direction.y }

        // wall collision
        if (
          newHead.x < 0 ||
          newHead.x >= GRID_SIZE ||
          newHead.y < 0 ||
          newHead.y >= GRID_SIZE
        ) {
          setIsGameOver(true)
          setIsPaused(true)
          return currentSnake
        }

        // self collision
        if (currentSnake.some((s) => s.x === newHead.x && s.y === newHead.y)) {
          setIsGameOver(true)
          setIsPaused(true)
          return currentSnake
        }

        const ateFood = newHead.x === food.x && newHead.y === food.y
        const newSnake = [newHead, ...currentSnake]
        if (!ateFood) {
          newSnake.pop()
        } else {
          setFood(getRandomFoodPosition(newSnake))
          setScore((v) => v + 1)
          setSpeedMs((ms) => Math.max(60, ms - 4))
        }
        return newSnake
      })
    }, speedMs)
    return () => clearInterval(interval)
  }, [direction, isPaused, isGameOver, food, speedMs])

  useEffect(() => {
    if (score > highScore) {
      setHighScore(score)
      localStorage.setItem('highScore', String(score))
    }
  }, [score, highScore])

  const handleReset = () => {
    setSnake(INITIAL_SNAKE)
    setDirection(INITIAL_DIRECTION)
    setFood(getRandomFoodPosition(INITIAL_SNAKE))
    setScore(0)
    setSpeedMs(120)
    setIsGameOver(false)
    setIsPaused(false)
  }

  const handlePauseResume = () => {
    if (isGameOver) return
    setIsPaused((v) => !v)
  }

  const mobileControls = useMemo(() => (
    <div className="controls">
      <button aria-label="Up" onClick={() => setDirection((prev) => (prev.y === 1 ? prev : { x: 0, y: -1 }))}>?</button>
      <div className="controls-row">
        <button aria-label="Left" onClick={() => setDirection((prev) => (prev.x === 1 ? prev : { x: -1, y: 0 }))}>?</button>
        <button aria-label="Right" onClick={() => setDirection((prev) => (prev.x === -1 ? prev : { x: 1, y: 0 }))}>?</button>
      </div>
      <button aria-label="Down" onClick={() => setDirection((prev) => (prev.y === -1 ? prev : { x: 0, y: 1 }))}>?</button>
    </div>
  ), [])

  return (
    <div className="page">
      <h1 className="title">Snake</h1>
      <div className="hud">
        <div className="stat">Score: <strong>{score}</strong></div>
        <div className="stat">Best: <strong>{highScore}</strong></div>
      </div>

      <div className="board" style={{ width: BOARD_SIZE, height: BOARD_SIZE }}>
        <canvas ref={canvasRef} width={BOARD_SIZE} height={BOARD_SIZE} />
        {!isGameOver && isPaused && (
          <div className="overlay">
            <div className="overlay-card">
              <div className="overlay-title">Paused</div>
              <div className="overlay-subtitle">Press Resume to continue</div>
            </div>
          </div>
        )}
      </div>

      <div className="actions">
        <button className="primary" onClick={handlePauseResume}>{isGameOver ? 'Game Over' : (isPaused ? 'Resume' : 'Pause')}</button>
        <button onClick={handleReset}>Reset</button>
      </div>

      <div className="mobile-only">
        {mobileControls}
      </div>

      <footer className="footer">Use Arrow keys or WASD. Eat red squares. Don?t crash.</footer>
    </div>
  )
}
