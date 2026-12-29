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
  const SNAKE_BODY = "#56d97d";
  const SNAKE_HEAD = "#7cec9e";
  const FOOD_RED = "#f06d4f";
  const FOOD_STEM = "#8dcb6a";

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

  const roundRect = (x, y, w, h, r) => {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  };

  const drawGrid = () => {
    ctx.fillStyle = "#0e1710";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let y = 0; y < GRID_SIZE; y += 1) {
      for (let x = 0; x < GRID_SIZE; x += 1) {
        const tint = (x + y) % 2 === 0 ? "#223328" : "#1b2b20";
        ctx.fillStyle = tint;
        ctx.fillRect(x * CELL_SIZE, y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
      }
    }

    ctx.strokeStyle = "rgba(94, 122, 100, 0.22)";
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

  const drawSnakeSegment = (cell, color, alpha = 1) => {
    const inset = 2;
    const x = cell.x * CELL_SIZE + inset;
    const y = cell.y * CELL_SIZE + inset;
    const size = CELL_SIZE - inset * 2;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    roundRect(x, y, size, size, size * 0.28);
    ctx.fill();

    ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
    roundRect(x + size * 0.1, y + size * 0.08, size * 0.72, size * 0.28, size * 0.14);
    ctx.fill();
    ctx.restore();
  };

  const drawHeadDetails = (head, direction) => {
    const centerX = head.x * CELL_SIZE + CELL_SIZE / 2;
    const centerY = head.y * CELL_SIZE + CELL_SIZE / 2;
    const eyeOffset = CELL_SIZE * 0.2;
    const eyeRadius = CELL_SIZE * 0.08;
    const pupilRadius = CELL_SIZE * 0.04;

    let eyeAX = centerX - eyeOffset;
    let eyeAY = centerY - eyeOffset;
    let eyeBX = centerX + eyeOffset;
    let eyeBY = centerY - eyeOffset;

    if (direction === "up") {
      eyeAY = centerY - eyeOffset;
      eyeBY = centerY - eyeOffset;
    } else if (direction === "down") {
      eyeAY = centerY + eyeOffset;
      eyeBY = centerY + eyeOffset;
    } else if (direction === "left") {
      eyeAX = centerX - eyeOffset;
      eyeBX = centerX - eyeOffset;
      eyeAY = centerY - eyeOffset;
      eyeBY = centerY + eyeOffset;
    } else if (direction === "right") {
      eyeAX = centerX + eyeOffset;
      eyeBX = centerX + eyeOffset;
      eyeAY = centerY - eyeOffset;
      eyeBY = centerY + eyeOffset;
    }

    const drawEye = (x, y) => {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(x, y, eyeRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#122118";
      ctx.beginPath();
      ctx.arc(x, y, pupilRadius, 0, Math.PI * 2);
      ctx.fill();
    };

    drawEye(eyeAX, eyeAY);
    drawEye(eyeBX, eyeBY);
  };

  const drawFood = (food) => {
    const cx = food.x * CELL_SIZE + CELL_SIZE / 2;
    const cy = food.y * CELL_SIZE + CELL_SIZE / 2;
    const radius = CELL_SIZE * 0.33;

    ctx.fillStyle = FOOD_RED;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
    ctx.beginPath();
    ctx.arc(cx - radius * 0.35, cy - radius * 0.35, radius * 0.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = FOOD_STEM;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - radius);
    ctx.lineTo(cx + radius * 0.3, cy - radius * 1.45);
    ctx.stroke();
  };

  const render = (state) => {
    drawGrid();

    if (state.food) {
      drawFood(state.food);
    }

    state.snake.forEach((seg, index) => {
      if (index === 0) {
        drawSnakeSegment(seg, SNAKE_HEAD);
      } else {
        const fade = Math.max(0.7, 1 - index * 0.015);
        drawSnakeSegment(seg, SNAKE_BODY, fade);
      }
    });
    drawHeadDetails(state.snake[0], state.direction);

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
    pauseBtn.textContent = "Pause";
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
