(() => {
  const canvas = document.querySelector("#snake-canvas");
  if (!canvas) return;

  const context = canvas.getContext("2d");
  const scoreElement = document.querySelector("[data-game-score]");
  const highScoreElement = document.querySelector("[data-game-high-score]");
  const statusElement = document.querySelector("[data-game-status]");
  const startButton = document.querySelector("[data-game-start]");
  const pauseButton = document.querySelector("[data-game-pause]");
  const restartButton = document.querySelector("[data-game-restart]");
  const directionButtons = document.querySelectorAll("[data-game-direction]");

  const cells = 20;
  const cellSize = canvas.width / cells;
  const tickRate = 120;
  const directions = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
  };
  const keyDirections = {
    ArrowUp: "up",
    w: "up",
    W: "up",
    ArrowDown: "down",
    s: "down",
    S: "down",
    ArrowLeft: "left",
    a: "left",
    A: "left",
    ArrowRight: "right",
    d: "right",
    D: "right",
  };

  let snake = [];
  let food = { x: 14, y: 10 };
  let direction = directions.right;
  let queuedDirection = directions.right;
  let directionLocked = false;
  let score = 0;
  let highScore = readHighScore();
  let status = "ready";
  let timer = null;
  let timerStarts = 0;

  function readHighScore() {
    try {
      return Number.parseInt(localStorage.getItem("snake-high-score") ?? "0", 10) || 0;
    } catch {
      return 0;
    }
  }

  function writeHighScore() {
    try {
      localStorage.setItem("snake-high-score", String(highScore));
    } catch {
      // The game remains playable when storage is unavailable.
    }
  }

  function sameCell(first, second) {
    return first.x === second.x && first.y === second.y;
  }

  function resetState() {
    stopTimer();
    snake = [
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 },
    ];
    direction = directions.right;
    queuedDirection = directions.right;
    directionLocked = false;
    score = 0;
    status = "ready";
    placeFood();
    updateInterface();
    render();
  }

  function placeFood() {
    const available = [];
    for (let y = 0; y < cells; y += 1) {
      for (let x = 0; x < cells; x += 1) {
        if (!snake.some((segment) => segment.x === x && segment.y === y)) {
          available.push({ x, y });
        }
      }
    }
    food = available[Math.floor(Math.random() * available.length)] ?? { x: 0, y: 0 };
  }

  function updateInterface() {
    if (scoreElement) scoreElement.textContent = String(score);
    if (highScoreElement) highScoreElement.textContent = String(highScore);
    if (statusElement) {
      statusElement.textContent =
        {
          ready: "Ready",
          running: "Running",
          paused: "Paused",
          gameover: "Game Over",
        }[status] ?? status;
    }
    if (pauseButton) pauseButton.textContent = status === "paused" ? "Resume" : "Pause";
  }

  function render() {
    context.fillStyle = "#090e14";
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.strokeStyle = "rgba(168, 182, 200, 0.06)";
    context.lineWidth = 1;
    for (let index = 1; index < cells; index += 1) {
      const point = index * cellSize;
      context.beginPath();
      context.moveTo(point, 0);
      context.lineTo(point, canvas.height);
      context.stroke();
      context.beginPath();
      context.moveTo(0, point);
      context.lineTo(canvas.width, point);
      context.stroke();
    }

    context.fillStyle = "#ff758f";
    context.beginPath();
    context.arc(
      food.x * cellSize + cellSize / 2,
      food.y * cellSize + cellSize / 2,
      cellSize * 0.32,
      0,
      Math.PI * 2,
    );
    context.fill();

    snake.forEach((segment, index) => {
      context.fillStyle = index === 0 ? "#9af3d5" : "#62e6ba";
      context.fillRect(
        segment.x * cellSize + 1,
        segment.y * cellSize + 1,
        cellSize - 2,
        cellSize - 2,
      );
    });
  }

  function isOutside(cell) {
    return cell.x < 0 || cell.y < 0 || cell.x >= cells || cell.y >= cells;
  }

  function finishGame() {
    stopTimer();
    status = "gameover";
    highScore = Math.max(highScore, score);
    writeHighScore();
    updateInterface();
  }

  function step() {
    direction = queuedDirection;
    const head = snake[0];
    const next = { x: head.x + direction.x, y: head.y + direction.y };
    const eats = sameCell(next, food);
    const collisionBody = eats ? snake : snake.slice(0, -1);

    if (isOutside(next) || collisionBody.some((segment) => sameCell(segment, next))) {
      finishGame();
      directionLocked = false;
      return;
    }

    snake.unshift(next);
    if (eats) {
      score += 10;
      highScore = Math.max(highScore, score);
      writeHighScore();
      placeFood();
    } else {
      snake.pop();
    }

    directionLocked = false;
    updateInterface();
    render();
  }

  function ensureTimer() {
    if (timer !== null) return;
    timer = window.setInterval(step, tickRate);
    timerStarts += 1;
  }

  function stopTimer() {
    if (timer === null) return;
    window.clearInterval(timer);
    timer = null;
  }

  function start() {
    if (status === "gameover") resetState();
    status = "running";
    updateInterface();
    ensureTimer();
  }

  function togglePause() {
    if (status === "ready" || status === "gameover") return;
    if (status === "running") {
      status = "paused";
      stopTimer();
    } else {
      status = "running";
      ensureTimer();
    }
    updateInterface();
  }

  function restart() {
    resetState();
    start();
  }

  function setDirection(name) {
    const nextDirection = directions[name];
    if (!nextDirection || directionLocked) return false;
    if (
      nextDirection.x === -direction.x &&
      nextDirection.y === -direction.y
    ) {
      return false;
    }
    queuedDirection = nextDirection;
    directionLocked = true;
    return true;
  }

  document.addEventListener("keydown", (event) => {
    const next = keyDirections[event.key];
    if (!next) return;
    event.preventDefault();
    setDirection(next);
  });

  startButton?.addEventListener("click", start);
  pauseButton?.addEventListener("click", togglePause);
  restartButton?.addEventListener("click", restart);
  directionButtons.forEach((button) => {
    button.addEventListener("click", () => {
      setDirection(button.dataset.gameDirection);
    });
  });

  window.snakeGame = { start, pause: togglePause, restart, setDirection };
  window.snakeGameTest = {
    getState: () => ({
      snake: snake.map((segment) => ({ ...segment })),
      food: { ...food },
      direction: { ...direction },
      score,
      highScore,
      status,
    }),
    getTimerStarts: () => timerStarts,
    isTimerActive: () => timer !== null,
    pauseTimer: stopTimer,
    reset: resetState,
    setDirection,
    setFood: (nextFood) => {
      food = { ...nextFood };
      render();
    },
    setSnake: (nextSnake, nextDirection) => {
      snake = nextSnake.map((segment) => ({ ...segment }));
      direction = directions[nextDirection];
      queuedDirection = directions[nextDirection];
      directionLocked = false;
      render();
    },
    step,
  };

  resetState();
})();
