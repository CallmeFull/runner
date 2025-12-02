const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resizeCanvas();
window.addEventListener("resize", resizeCanvas);

const gravity = 1.2;
let score = 0;
let speed = 6;
let gameState = "menu"; // "menu" | "playing" | "gameover";
let bestScore = Number(localStorage.getItem("runnerRBest")) || 0;

// Load Images
const characterImg = new Image();
characterImg.src = "assets/character.png";

const logoImg = new Image();
logoImg.src = "assets/logo.png";

// Background layers (simple parallax)
const bgColorTop = "#111";
const bgColorBottom = "#222";
const groundColor = "#181818";

const clouds = [];
const hills = [];

function initBackground() {
  clouds.length = 0;
  hills.length = 0;
  for (let i = 0; i < 5; i++) {
    clouds.push({
      x: Math.random() * canvas.width,
      y: 50 + Math.random() * (canvas.height * 0.3),
      r: 40 + Math.random() * 40,
      speed: 0.5 + Math.random()
    });
  }
  for (let i = 0; i < 4; i++) {
    hills.push({
      x: i * (canvas.width / 2),
      y: canvas.height - 120,
      w: canvas.width / 2 + 100,
      h: 200,
      speed: 1.5
    });
  }
}

// Player
const player = {
  x: 150,
  y: 0,
  w: 120,
  h: 120,
  vy: 0,
  jumping: false,
  groundY: 0,
  runPhase: 0
};

// Obstacles & Logos
const obstacles = [];
const logos = [];

// Sounds
const jumpSfx = new Audio("assets/jump.wav");
const hitSfx = new Audio("assets/hit.wav");
const bgMusic = new Audio("assets/bg-music.wav");
bgMusic.loop = true;
bgMusic.volume = 0.6;

function resetGameVars() {
  score = 0;
  speed = 6;
  obstacles.length = 0;
  logos.length = 0;
  player.groundY = canvas.height - 180;
  player.y = player.groundY;
  player.vy = 0;
  player.jumping = false;
  player.runPhase = 0;
  initBackground();
}

function spawnObstacle() {
  obstacles.push({
    x: canvas.width + 60,
    y: canvas.height - 120,
    w: 60,
    h: 60,
  });
}

function spawnLogo() {
  logos.push({
    x: canvas.width + 60,
    y: canvas.height - 250,
    w: 50,
    h: 50,
  });
}

function jump() {
  if (!player.jumping && gameState === "playing") {
    player.vy = -22;
    player.jumping = true;
    try { jumpSfx.currentTime = 0; jumpSfx.play(); } catch(e) {}
  }
}

document.addEventListener("keydown", (e) => {
  if (e.code === "Space" || e.code === "ArrowUp") {
    if (gameState === "menu") {
      startGame();
    } else if (gameState === "playing") {
      jump();
    } else if (gameState === "gameover") {
      gameState = "menu";
    }
  }
});

// Mobile / mouse controls
canvas.addEventListener("click", () => {
  if (gameState === "menu") {
    startGame();
  } else if (gameState === "playing") {
    jump();
  } else if (gameState === "gameover") {
    gameState = "menu";
  }
});

canvas.addEventListener("touchstart", (e) => {
  e.preventDefault();
  if (gameState === "menu") {
    startGame();
  } else if (gameState === "playing") {
    jump();
  } else if (gameState === "gameover") {
    gameState = "menu";
  }
}, { passive: false });

function startGame() {
  resetGameVars();
  gameState = "playing";
  try { bgMusic.currentTime = 0; bgMusic.play(); } catch(e) {}
}

function gameOver() {
  gameState = "gameover";
  try { hitSfx.currentTime = 0; hitSfx.play(); } catch(e) {}
  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem("runnerRBest", bestScore);
  }
}

// Drawing helpers
function drawBackground() {
  const midY = canvas.height * 0.6;
  const grd = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grd.addColorStop(0, bgColorTop);
  grd.addColorStop(1, bgColorBottom);
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // hills
  hills.forEach(h => {
    h.x -= h.speed;
    if (h.x + h.w < 0) {
      h.x = canvas.width + Math.random() * 200;
    }
    ctx.fillStyle = "#101820";
    ctx.beginPath();
    ctx.moveTo(h.x, h.y);
    ctx.quadraticCurveTo(h.x + h.w / 2, h.y - h.h, h.x + h.w, h.y);
    ctx.lineTo(h.x + h.w, canvas.height);
    ctx.lineTo(h.x, canvas.height);
    ctx.closePath();
    ctx.fill();
  });

  // clouds
  clouds.forEach(c => {
    c.x -= c.speed;
    if (c.x + c.r < -50) {
      c.x = canvas.width + 50;
      c.y = 50 + Math.random() * (canvas.height * 0.3);
    }
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.arc(c.x + c.r * 0.8, c.y + 10, c.r * 0.8, 0, Math.PI * 2);
    ctx.arc(c.x - c.r * 0.6, c.y + 5, c.r * 0.6, 0, Math.PI * 2);
    ctx.fill();
  });

  // ground
  ctx.fillStyle = groundColor;
  ctx.fillRect(0, canvas.height - 100, canvas.width, 120);
}

function drawPlayer() {
  let drawY = player.y;
  if (!player.jumping && gameState === "playing") {
    player.runPhase += 0.2;
    drawY += Math.sin(player.runPhase) * 5;
  }
  ctx.drawImage(characterImg, player.x, drawY, player.w, player.h);
}

function updatePlaying() {
  // physics
  player.vy += gravity;
  player.y += player.vy;

  if (player.y > player.groundY) {
    player.y = player.groundY;
    player.jumping = false;
    player.vy = 0;
  }

  // spawn stuff
  if (Math.random() < 0.018) spawnObstacle();
  if (Math.random() < 0.012) spawnLogo();

  // obstacles
  for (let i = obstacles.length - 1; i >= 0; i--) {
    const o = obstacles[i];
    o.x -= speed;

    ctx.fillStyle = "#00FF4A";
    ctx.fillRect(o.x, o.y, o.w, o.h);

    if (
      player.x < o.x + o.w &&
      player.x + player.w > o.x &&
      player.y < o.y + o.h &&
      player.y + player.h > o.y
    ) {
      gameOver();
    }

    if (o.x + o.w < 0) obstacles.splice(i, 1);
  }

  // logos
  for (let i = logos.length - 1; i >= 0; i--) {
    const L = logos[i];
    L.x -= speed * 1.1;

    ctx.drawImage(logoImg, L.x, L.y, L.w, L.h);

    if (
      player.x < L.x + L.w &&
      player.x + player.w > L.x &&
      player.y < L.y + L.h &&
      player.y + player.h > L.y
    ) {
      score += 10;
      speed += 0.4;
      logos.splice(i, 1);
    }

    if (L.x + L.w < 0) logos.splice(i, 1);
  }
}

function drawHUD() {
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 28px system-ui";
  ctx.textAlign = "left";
  ctx.fillText("Score: " + score, 24, 48);
  ctx.fillText("Best: " + bestScore, 24, 84);
}

function drawMenu() {
  ctx.fillStyle = "rgba(0,0,0,0.75)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.textAlign = "center";
  ctx.fillStyle = "#ADFF2F";
  ctx.font = "bold 56px system-ui";
  ctx.fillText("RUNNER - R", canvas.width / 2, canvas.height / 2 - 80);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "24px system-ui";
  ctx.fillText("Tap / Click / Space to START", canvas.width / 2, canvas.height / 2);
  ctx.fillText("Jump: Space, Arrow Up, or Tap", canvas.width / 2, canvas.height / 2 + 40);

  ctx.font = "20px system-ui";
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.fillText("Collect green logos for score + speed boost", canvas.width / 2, canvas.height / 2 + 90);
  ctx.fillText("Avoid green blocks. One hit = game over.", canvas.width / 2, canvas.height / 2 + 120);

  ctx.fillText("Best Score: " + bestScore, canvas.width / 2, canvas.height / 2 + 170);
}

function drawGameOver() {
  ctx.fillStyle = "rgba(0,0,0,0.78)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.textAlign = "center";
  ctx.fillStyle = "#FF5555";
  ctx.font = "bold 52px system-ui";
  ctx.fillText("GAME OVER", canvas.width / 2, canvas.height / 2 - 60);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "26px system-ui";
  ctx.fillText("Score: " + score, canvas.width / 2, canvas.height / 2);
  ctx.fillText("Best: " + bestScore, canvas.width / 2, canvas.height / 2 + 40);

  ctx.font = "22px system-ui";
  ctx.fillText("Tap / Click / Space to return to menu", canvas.width / 2, canvas.height / 2 + 90);
}

function loop() {
  drawBackground();

  if (gameState === "playing") {
    updatePlaying();
    drawPlayer();
    drawHUD();
  } else if (gameState === "menu") {
    drawPlayer();
    drawHUD();
    drawMenu();
  } else if (gameState === "gameover") {
    drawPlayer();
    drawHUD();
    drawGameOver();
  }

  requestAnimationFrame(loop);
}

resetGameVars();
loop();
