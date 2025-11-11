// ======================================================
// MazeFest Core Generator (v3.2)
// Supports: Square, Circle, Rectangle, Hexagon, Pentagon
// Algorithms: Prim's (Easy), Kruskal's (Medium), Backtracker (Hard)
// ======================================================

function generateMaze(algo, shape, size, showSolution = false) {
  const canvas = document.getElementById("mazeCanvas");
  const ctx = canvas.getContext("2d");

  // Adjust ratio for rectangular maze
  let cols = size;
  let rows = size;

  if (shape === "Rectangle") {
    cols = Math.floor(size * 1.5); // wider
    rows = Math.floor(size * 0.75); // shorter
  }

  const cellSize = Math.min(canvas.width / cols, canvas.height / rows);

  // Initialize grid
  const grid = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({
      visited: false,
      walls: [true, true, true, true], // top, right, bottom, left
    }))
  );

  // Apply shape mask
  const mask = shapeMask(shape, cols, rows);

  // Choose algorithm
  if (algo === "prim") primMaze(grid, cols, rows, mask);
  else if (algo === "kruskal") kruskalMaze(grid, cols, rows, mask);
  else backtrackMaze(grid, cols, rows, mask);

  // Ensure solvable path
  ensureSolvable(grid, rows, cols, mask);

  // Draw maze
  drawMaze(ctx, grid, cols, rows, cellSize, mask, showSolution, shape);
}

// ======================================================
// SHAPE MASKS
// ======================================================
function shapeMask(shape, cols, rows) {
  const mask = Array.from({ length: rows }, () => Array(cols).fill(true));
  const cx = cols / 2;
  const cy = rows / 2;
  const r = Math.min(cols, rows) / 2 - 2;

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (shape === "Circle") {
        if (dist > r) mask[y][x] = false;
      } else if (shape === "Hexagon") {
        const qx = Math.abs(dx);
        const qy = Math.abs(dy);
        if (qx + qy / 1.7 > r * 0.95) mask[y][x] = false;
      } else if (shape === "Rectangle") {
        mask[y][x] = true; // full rectangle
      } else if (shape === "Pentagon") {
        const angle = Math.atan2(dy, dx);
        const n = 5;
        const limit =
          Math.cos(Math.PI / n) /
          Math.cos(((angle % ((2 * Math.PI) / n)) - Math.PI / n));
        if (dist > r * limit) mask[y][x] = false;
      } else {
        mask[y][x] = true;
      }
    }
  }
  return mask;
}

// ======================================================
// PRIM'S ALGORITHM (Easy)
// ======================================================
function primMaze(grid, cols, rows, mask) {
  let walls = [];
  grid[0][0].visited = true;
  addWalls(0, 0);

  while (walls.length > 0) {
    const i = Math.floor(Math.random() * walls.length);
    const [r, c, dir] = walls.splice(i, 1)[0];
    const [nr, nc] = neighbor(r, c, dir);
    if (valid(nr, nc) && !grid[nr][nc].visited && mask[nr][nc]) {
      grid[r][c].walls[dir] = false;
      grid[nr][nc].walls[(dir + 2) % 4] = false;
      grid[nr][nc].visited = true;
      addWalls(nr, nc);
    }
  }

  function addWalls(r, c) {
    for (let d = 0; d < 4; d++) {
      const [nr, nc] = neighbor(r, c, d);
      if (valid(nr, nc) && !grid[nr][nc].visited && mask[nr][nc])
        walls.push([r, c, d]);
    }
  }
  function neighbor(r, c, d) {
    if (d === 0) return [r - 1, c];
    if (d === 1) return [r, c + 1];
    if (d === 2) return [r + 1, c];
    return [r, c - 1];
  }
  function valid(r, c) {
    return r >= 0 && c >= 0 && r < rows && c < cols;
  }
}

// ======================================================
// KRUSKAL'S ALGORITHM (Medium)
// ======================================================
function kruskalMaze(grid, cols, rows, mask) {
  const parent = new Array(rows * cols).fill(0).map((_, i) => i);
  function find(i) {
    return parent[i] === i ? i : (parent[i] = find(parent[i]));
  }
  function union(a, b) {
    parent[find(a)] = find(b);
  }

  const edges = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!mask[r][c]) continue;
      if (r < rows - 1 && mask[r + 1][c]) edges.push([[r, c], [r + 1, c], 2]);
      if (c < cols - 1 && mask[r][c + 1]) edges.push([[r, c], [r, c + 1], 1]);
    }
  }

  shuffle(edges);
  edges.forEach((e) => {
    const [[r1, c1], [r2, c2], dir] = e;
    const idx1 = r1 * cols + c1,
      idx2 = r2 * cols + c2;
    if (find(idx1) !== find(idx2)) {
      union(idx1, idx2);
      grid[r1][c1].walls[dir] = false;
      grid[r2][c2].walls[(dir + 2) % 4] = false;
    }
  });
}

// ======================================================
// BACKTRACKING ALGORITHM (Hard)
// ======================================================
function backtrackMaze(grid, cols, rows, mask) {
  const stack = [[0, 0]];
  grid[0][0].visited = true;

  while (stack.length) {
    const [r, c] = stack[stack.length - 1];
    const neighbors = [];

    const dirs = [
      [-1, 0, 0, 2],
      [0, 1, 1, 3],
      [1, 0, 2, 0],
      [0, -1, 3, 1],
    ];

    for (const [dr, dc, w1, w2] of dirs) {
      const nr = r + dr,
        nc = c + dc;
      if (
        nr >= 0 &&
        nr < rows &&
        nc >= 0 &&
        nc < cols &&
        !grid[nr][nc].visited &&
        mask[nr][nc]
      )
        neighbors.push([nr, nc, w1, w2]);
    }

    if (neighbors.length) {
      const [nr, nc, w1, w2] =
        neighbors[Math.floor(Math.random() * neighbors.length)];
      grid[r][c].walls[w1] = false;
      grid[nr][nc].walls[w2] = false;
      grid[nr][nc].visited = true;
      stack.push([nr, nc]);
    } else stack.pop();
  }
}

// ======================================================
// DRAW MAZE
// ======================================================
function drawMaze(ctx, grid, cols, rows, cell, mask, showSolution, shape) {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.strokeStyle = "#000";
  ctx.lineWidth = 2;

  // Entry / Exit
  grid[0][0].walls[3] = false;
  grid[rows - 1][cols - 1].walls[1] = false;

  // Rectangle shape background
  let offsetX = 0;
  let offsetY = 0;

  if (shape === "Rectangle") {
    const mazeW = cols * cell;
    const mazeH = rows * cell;
    offsetX = (ctx.canvas.width - mazeW) / 2;
    offsetY = (ctx.canvas.height - mazeH) / 2;
    ctx.fillStyle = "white";
    ctx.fillRect(offsetX, offsetY, mazeW, mazeH);
    ctx.translate(offsetX, offsetY);
  } else {
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  }

  // Draw maze grid
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!mask[r][c]) continue;
      const x = c * cell;
      const y = r * cell;
      const w = grid[r][c].walls;
      ctx.beginPath();
      if (w[0]) ctx.moveTo(x, y), ctx.lineTo(x + cell, y);
      if (w[1]) ctx.moveTo(x + cell, y), ctx.lineTo(x + cell, y + cell);
      if (w[2]) ctx.moveTo(x + cell, y + cell), ctx.lineTo(x, y + cell);
      if (w[3]) ctx.moveTo(x, y + cell), ctx.lineTo(x, y);
      ctx.stroke();
    }
  }

  if (showSolution) drawSolution(ctx, grid, cell);

  // Reset transform and draw entry/exit
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawEntryExit(ctx, cols * cell, rows * cell, shape, cell);
}

// ======================================================
// ENTRY / EXIT MARKERS (Aligned neatly)
// ======================================================
function drawEntryExit(ctx, w, h, shape, cell) {
  ctx.save();

  let offsetX = 0;
  let offsetY = 0;

  if (shape === "Rectangle") {
    offsetX = (ctx.canvas.width - w) / 2;
    offsetY = (ctx.canvas.height - h) / 2;
  }

  // START ARROW
  ctx.fillStyle = "green";
  ctx.beginPath();
  ctx.moveTo(offsetX + cell * 0.4, offsetY + cell * 0.5);
  ctx.lineTo(offsetX + cell * 0.9, offsetY + cell * 0.3);
  ctx.lineTo(offsetX + cell * 0.9, offsetY + cell * 0.7);
  ctx.closePath();
  ctx.fill();

  // END ARROW
  ctx.fillStyle = "red";
  ctx.beginPath();
  ctx.moveTo(offsetX + w - cell * 0.4, offsetY + h - cell * 0.5);
  ctx.lineTo(offsetX + w - cell * 0.9, offsetY + h - cell * 0.3);
  ctx.lineTo(offsetX + w - cell * 0.9, offsetY + h - cell * 0.7);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

// ======================================================
// SOLUTION PATH
// ======================================================
function drawSolution(ctx, grid, cell) {
  const rows = grid.length,
    cols = grid[0].length;
  const visited = Array.from({ length: rows }, () => Array(cols).fill(false));
  const path = [];
  dfs(0, 0);
  ctx.strokeStyle = "blue";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (const [r, c] of path)
    ctx.lineTo(c * cell + cell / 2, r * cell + cell / 2);
  ctx.stroke();

  function dfs(r, c) {
    visited[r][c] = true;
    path.push([r, c]);
    if (r === rows - 1 && c === cols - 1) return true;
    const dirs = [
      [-1, 0, 0],
      [0, 1, 1],
      [1, 0, 2],
      [0, -1, 3],
    ];
    for (const [dr, dc, w] of dirs) {
      const nr = r + dr,
        nc = c + dc;
      if (
        nr >= 0 &&
        nr < rows &&
        nc >= 0 &&
        nc < cols &&
        !visited[nr][nc] &&
        !grid[r][c].walls[w]
      ) {
        if (dfs(nr, nc)) return true;
      }
    }
    path.pop();
    return false;
  }
}

// ======================================================
// ENSURE SOLVABLE PATH
// ======================================================
function ensureSolvable(grid, rows, cols, mask) {
  const n = rows * cols;
  const parent = new Array(n).fill(0).map((_, i) => i);
  function find(i) {
    return parent[i] === i ? i : (parent[i] = find(parent[i]));
  }
  function union(a, b) {
    parent[find(a)] = find(b);
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      if (!mask[r][c]) continue;
      if (r < rows - 1 && !grid[r][c].walls[2] && mask[r + 1][c])
        union(idx, (r + 1) * cols + c);
      if (c < cols - 1 && !grid[r][c].walls[1] && mask[r][c + 1])
        union(idx, r * cols + (c + 1));
    }
  }

  const start = 0,
    end = (rows - 1) * cols + (cols - 1);
  if (find(start) === find(end)) return;

  // Force-connect start to end
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      if (find(start) === find(end)) return;
      const idx = r * cols + c;
      if (mask[r][c] && Math.random() < 0.05) {
        grid[r][c].walls[1] = false;
        grid[r][c + 1].walls[3] = false;
        union(idx, idx + 1);
      }
    }
  }
}

// ======================================================
// UTILS
// ======================================================
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
