const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

let state = "menu";           // menu | math_start | playing | math_lose | shop
let bird = { x: 100, y: 300, vy: 0, radius: 18, color: "yellow", trail: false };
let pipes = [];
let particles = [];
let score = 0;
let coins = localStorage.getItem("coins") ? parseInt(localStorage.getItem("coins")) : 0;
let owned = { blue: false, red: false, trail: false };
let currentSkin = "default";

const GRAVITY = 0.55;
const JUMP = -11;
const PIPE_GAP = 160;
const PIPE_WIDTH = 70;

// DOM elementlari
const menu = document.getElementById("menu");
const mathScreen = document.getElementById("mathScreen");
const shopScreen = document.getElementById("shopScreen");
const gameOverScreen = document.getElementById("gameOverScreen");
const coinsEl = document.getElementById("coins");
const shopCoinsEl = document.getElementById("shopCoins");
const problemEl = document.getElementById("problem");
const optionsEl = document.getElementById("options");
const finalScoreEl = document.getElementById("finalScore");

// =============== YORDAMCHI FUNKSİYALAR ===============
function showScreen(screenName) {
  [menu, mathScreen, shopScreen, gameOverScreen].forEach(s => s.classList.add("hidden"));
  if (screenName === "menu") menu.classList.remove("hidden");
  if (screenName === "math") mathScreen.classList.remove("hidden");
  if (screenName === "shop") shopScreen.classList.remove("hidden");
  if (screenName === "gameover") gameOverScreen.classList.remove("hidden");
}

function updateCoins() {
  localStorage.setItem("coins", coins);
  coinsEl.textContent = coins;
  shopCoinsEl.textContent = coins;
}

function generateProblem() {
  let a = Math.floor(Math.random() * 5) + 2;
  let x = Math.floor(Math.random() * 15) + 3;
  let b = Math.floor(Math.random() * 20) - 10;
  let c = a * x + b;

  let problem = `${a}x + ${b} = ${c}`;
  let correct = x;

  let wrongs = [];
  while (wrongs.length < 3) {
    let w = correct + Math.floor(Math.random() * 11) - 5;
    if (w > 0 && w !== correct && !wrongs.includes(w)) wrongs.push(w);
  }

  let answers = [correct, ...wrongs];
  answers.sort(() => Math.random() - 0.5);

  problemEl.textContent = problem;
  optionsEl.innerHTML = "";
  answers.forEach(ans => {
    let div = document.createElement("div");
    div.className = "option";
    div.textContent = ans;
    div.onclick = () => checkAnswer(ans === correct);
    optionsEl.appendChild(div);
  });
}

function checkAnswer(correct) {
  if (correct) {
    if (state === "math_start") {
      state = "playing";
      resetGame();
    } else if (state === "math_lose") {
      state = "playing";
      resetGame();
    }
  } else {
    state = "menu";
    showScreen("menu");
  }
}

function resetGame() {
  bird.y = 300;
  bird.vy = 0;
  pipes = [];
  particles = [];
  score = 0;

  for (let i = 0; i < 3; i++) {
    pipes.push({
      x: canvas.width + i * 250,
      topHeight: Math.random() * 200 + 100
    });
  }
}

// =============== EVENT LAR ===============
window.addEventListener("keydown", e => {
  if (e.code === "Space" && state === "playing") {
    bird.vy = JUMP;
    createParticles();
  }
});

canvas.addEventListener("click", () => {
  if (state === "playing") {
    bird.vy = JUMP;
    createParticles();
  }
});

document.getElementById("startBtn").onclick = () => {
  state = "math_start";
  generateProblem();
  showScreen("math");
};

document.getElementById("shopBtn").onclick = () => {
  state = "shop";
  showScreen("shop");
};

document.getElementById("backBtn").onclick = () => {
  state = "menu";
  showScreen("menu");
};

document.getElementById("buyBlue").onclick = () => buyItem("blue", 80, () => bird.color = "#1976d2");
document.getElementById("buyRed").onclick = () => buyItem("red", 150, () => bird.color = "#d32f2f");
document.getElementById("buyTrail").onclick = () => buyItem("trail", 220, () => bird.trail = true);

function buyItem(key, price, onBuy) {
  if (coins >= price && !owned[key]) {
    coins -= price;
    owned[key] = true;
    onBuy();
    updateCoins();
    alert("Sotib olindi!");
  } else if (owned[key]) {
    alert("Bu allaqachon sotib olingan!");
  } else {
    alert("Tangalar yetarli emas!");
  }
}

function createParticles() {
  if (!bird.trail) return;
  for (let i = 0; i < 5; i++) {
    particles.push({
      x: bird.x + Math.random()*10 - 5,
      y: bird.y + Math.random()*10 - 5,
      vx: Math.random()*2 - 1,
      vy: Math.random()*2 - 1,
      life: 30 + Math.random()*20
    });
  }
}

// =============== GAME LOOP ===============
function loop() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // osmon gradient
  let grd = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grd.addColorStop(0, "#81d4fa");
  grd.addColorStop(1, "#4fc3f7");
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (state === "playing") {
    // bird
    bird.vy += GRAVITY;
    bird.y += bird.vy;

    ctx.fillStyle = bird.color || "yellow";
    ctx.beginPath();
    ctx.arc(bird.x, bird.y, bird.radius, 0, Math.PI*2);
    ctx.fill();

    // trail
    particles.forEach((p, i) => {
      p.x += p.vx;
      p.y += p.vy;
      p.life--;
      if (p.life <= 0) {
        particles.splice(i, 1);
        return;
      }
      ctx.globalAlpha = p.life / 50;
      ctx.fillStyle = "white";
      ctx.fillRect(p.x, p.y, 6, 6);
    });
    ctx.globalAlpha = 1;

    // pipes
    pipes.forEach(pipe => {
      pipe.x -= 2;

      // yuqori quvur
      ctx.fillStyle = "#4caf50";
      ctx.fillRect(pipe.x, 0, PIPE_WIDTH, pipe.topHeight);
      // pastki quvur
      ctx.fillRect(pipe.x, pipe.topHeight + PIPE_GAP, PIPE_WIDTH, canvas.height);

      // collision
      if (
        bird.x + bird.radius > pipe.x &&
        bird.x - bird.radius < pipe.x + PIPE_WIDTH &&
        (bird.y - bird.radius < pipe.topHeight || bird.y + bird.radius > pipe.topHeight + PIPE_GAP)
      ) {
        state = "math_lose";
        generateProblem();
        showScreen("math");
      }

      // score
      if (pipe.x + PIPE_WIDTH < bird.x && !pipe.passed) {
        score++;
        coins += 3;
        updateCoins();
        pipe.passed = true;
      }
    });

    // yangi pipe
    if (pipes[pipes.length-1].x < canvas.width - 220) {
      pipes.push({
        x: canvas.width + 50,
        topHeight: Math.random() * 200 + 100,
        passed: false
      });
    }

    // zamin va shift
    if (bird.y + bird.radius > canvas.height - 50 || bird.y - bird.radius < 0) {
      state = "math_lose";
      generateProblem();
      showScreen("math");
    }

    // UI
    ctx.fillStyle = "white";
    ctx.font = "bold 48px Arial";
    ctx.fillText(score, canvas.width/2 - 30, 80);
  }

  // menyular
  if (state === "menu") showScreen("menu");
  if (state === "shop") showScreen("shop");

  requestAnimationFrame(loop);
}

updateCoins();
showScreen("menu");
loop();