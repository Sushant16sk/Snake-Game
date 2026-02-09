(() => {
  const canvas = document.getElementById("board");
  const ctx = canvas.getContext("2d");
  const scoreEl = document.getElementById("score");
  const overlayEl = document.getElementById("overlay");
  const restartBtn = document.getElementById("restart");
  const pauseBtn = document.getElementById("pause");
  const touchButtons = document.querySelectorAll(".touch [data-dir]");

  const GRID_SIZE = 20;
  const CELL_SIZE = canvas.width / GRID_SIZE;
  const TICK_MS = 140;

  const DIRECTIONS = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
  };

  const OPPOSITES = {
    up: "down",
    down: "up",
    left: "right",
    right: "left",
  };

  const createInitialState = () => {
    const start = { x: Math.floor(GRID_SIZE / 2), y: Math.floor(GRID_SIZE / 2) };
    return {
      snake: [start, { x: start.x - 1, y: start.y }, { x: start.x - 2, y: start.y }],
      direction: "right",
      pendingDirection: "right",
      food: null,
      score: 0,
      alive: true,
      paused: false,
    };
  };

  const getRandomFreeCell = (snake) => {
    const occupied = new Set(snake.map((seg) => `${seg.x},${seg.y}`));
    const free = [];
    for (let y = 0; y < GRID_SIZE; y += 1) {
      for (let x = 0; x < GRID_SIZE; x += 1) {
        const key = `${x},${y}`;
        if (!occupied.has(key)) free.push({ x, y });
      }
    }
    if (free.length === 0) return null;
    return free[Math.floor(Math.random() * free.length)];
  };

  const placeFood = (state) => {
    return { ...state, food: getRandomFreeCell(state.snake) };
  };

  const step = (state) => {
    if (!state.alive || state.paused) return state;

    const direction = state.pendingDirection;
    const vector = DIRECTIONS[direction];
    const head = state.snake[0];
    const nextHead = { x: head.x + vector.x, y: head.y + vector.y };

    const hitWall =
      nextHead.x < 0 || nextHead.x >= GRID_SIZE || nextHead.y < 0 || nextHead.y >= GRID_SIZE;
    const hitSelf = state.snake.some((seg) => seg.x === nextHead.x && seg.y === nextHead.y);

    if (hitWall || hitSelf) {
      return { ...state, alive: false };
    }

    const nextSnake = [nextHead, ...state.snake];
    let nextScore = state.score;
    let nextFood = state.food;

    if (state.food && nextHead.x === state.food.x && nextHead.y === state.food.y) {
      nextScore += 1;
      nextFood = getRandomFreeCell(nextSnake);
    } else {
      nextSnake.pop();
    }

    return {
      ...state,
      snake: nextSnake,
      direction,
      food: nextFood,
      score: nextScore,
    };
  };

  const drawGrid = () => {
    ctx.fillStyle = "#101215";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#1f2530";
    ctx.lineWidth = 1;
    for (let i = 0; i <= GRID_SIZE; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * CELL_SIZE, 0);
      ctx.lineTo(i * CELL_SIZE, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * CELL_SIZE);
      ctx.lineTo(canvas.width, i * CELL_SIZE);
      ctx.stroke();
    }
  };

  const drawCell = (cell, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(cell.x * CELL_SIZE + 1, cell.y * CELL_SIZE + 1, CELL_SIZE - 2, CELL_SIZE - 2);
  };

  const render = (state) => {
    drawGrid();

    if (state.food) {
      drawCell(state.food, "#f06449");
    }

    state.snake.forEach((seg, index) => {
      drawCell(seg, index === 0 ? "#69e3a2" : "#4dd08a");
    });

    scoreEl.textContent = String(state.score);

    if (!state.alive) {
      overlayEl.textContent = "Game Over. Press Restart.";
      overlayEl.classList.add("visible");
    } else if (state.paused) {
      overlayEl.textContent = "Paused";
      overlayEl.classList.add("visible");
    } else {
      overlayEl.classList.remove("visible");
    }
  };

  let state = placeFood(createInitialState());
  let lastTick = performance.now();

  const loop = (timestamp) => {
    if (timestamp - lastTick >= TICK_MS) {
      state = step(state);
      lastTick = timestamp;
    }
    render(state);
    requestAnimationFrame(loop);
  };

  const setDirection = (dir) => {
    if (!DIRECTIONS[dir]) return;
    if (OPPOSITES[dir] === state.direction) return;
    state = { ...state, pendingDirection: dir };
  };

  const resetGame = () => {
    state = placeFood(createInitialState());
    lastTick = performance.now();
    render(state);
  };

  const togglePause = () => {
    if (!state.alive) return;
    state = { ...state, paused: !state.paused };
    pauseBtn.textContent = state.paused ? "Resume" : "Pause";
  };

  document.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"].includes(key)) {
      event.preventDefault();
    }
    if (key === "arrowup" || key === "w") setDirection("up");
    if (key === "arrowdown" || key === "s") setDirection("down");
    if (key === "arrowleft" || key === "a") setDirection("left");
    if (key === "arrowright" || key === "d") setDirection("right");
    if (key === " ") togglePause();
  });

  restartBtn.addEventListener("click", resetGame);
  pauseBtn.addEventListener("click", togglePause);

  touchButtons.forEach((btn) => {
    btn.addEventListener("click", () => setDirection(btn.dataset.dir));
  });

  render(state);
  requestAnimationFrame(loop);
})();
