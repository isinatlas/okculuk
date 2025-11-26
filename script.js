// Basit 2 oyunculu okçuluk oyunu
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;

const angleIn = document.getElementById('angle');
const angleVal = document.getElementById('angleVal');
const powerIn = document.getElementById('power');
const powerVal = document.getElementById('powerVal');
const shootBtn = document.getElementById('shoot');
const restartBtn = document.getElementById('restart');
const windEl = document.getElementById('wind');
const turnEl = document.getElementById('turn');
const msgEl = document.getElementById('message');

let groundY = H - 40;

// Time limit per turn
let timeLimit = 35; // seconds
let timeRemaining = timeLimit;
let turnStartTime = 0;
let timerInterval = null;

angleIn.addEventListener('input', ()=> {
  angleVal.textContent = angleIn.value;
  redrawWithGuide();
});
powerIn.addEventListener('input', ()=> powerVal.textContent = powerIn.value);

// Players: left (0) and right (1)
const players = [
  {x:80, y:groundY-40, w:26, h:40, color:'#1f77b4', dir:1, name:'Oyuncu 1'},
  {x:W-100, y:groundY-40, w:26, h:40, color:'#d62728', dir:-1, name:'Oyuncu 2'}
];

const wall = {x: W/2 - 20, y: groundY-120, w:40, h:120};

let windBase = 0; // base wind level
let windTime = 0; // for oscillation
let currentPlayer = 0; // 0 veya 1
let animating = false;
let animStartTime = 0; // for dynamic wind during flight

function randomizeWind(){
  // Random between -80 and +80
  windBase = Math.floor(Math.random()*161)-80;
  windTime = 0; // reset time for oscillation
  updateWindDisplay();
}

function getDynamicWind(time){
  // Oscillating wind: base wind + sine wave variation
  const windVariation = Math.sin(time * 2) * 30; // oscillates ±30
  return windBase + windVariation;
}

function updateWindDisplay(){
  const currentWind = getDynamicWind(windTime);
  if (Math.abs(currentWind) < 2) {
    windEl.innerHTML = 'Rüzgar: yok (neredeyse)';
    windEl.className = '';
  } else if (currentWind > 0) {
    windEl.innerHTML = `Rüzgar: ${Math.round(currentWind)} → (sağa)`;
    windEl.className = 'wind-pos';
  } else {
    windEl.innerHTML = `Rüzgar: ${Math.round(Math.abs(currentWind))} ← (sola)`;
    windEl.className = 'wind-neg';
  }
}

function drawScene(){
  // sky
  ctx.clearRect(0,0,W,H);
  ctx.fillStyle = '#87ceeb';
  ctx.fillRect(0,0,W,groundY);

  // ground
  ctx.fillStyle = '#6b8e23';
  ctx.fillRect(0,groundY,W,H-groundY);

  // wall
  ctx.fillStyle = '#6e5849';
  ctx.fillRect(wall.x, wall.y, wall.w, wall.h);

  // players
  players.forEach((p,i)=>{
    // body
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, p.w, p.h);
    // head
    ctx.beginPath();
    ctx.fillStyle = '#f7d9b6';
    ctx.arc(p.x + p.w/2, p.y - 8, 8, 0, Math.PI*2);
    ctx.fill();
    // bow indication
    ctx.strokeStyle = '#333';
    ctx.beginPath();
    const bx = p.x + (i===0 ? p.w+4 : -4);
    const by = p.y + 12;
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + p.dir*10, by - 6);
    ctx.stroke();
  });
}

function drawGuide(){
  // Draw guide line from current shooter based on angle
  const shooter = players[currentPlayer];
  const angleDeg = Number(angleIn.value);
  const angleRad = angleDeg * Math.PI / 180;
  const lineLen = 150;
  
  const startX = shooter.x + (shooter.dir === 1 ? shooter.w + 6 : -6);
  const startY = shooter.y + 12;
  const endX = startX + lineLen * Math.cos(angleRad) * shooter.dir;
  const endY = startY - lineLen * Math.sin(angleRad);
  
  ctx.strokeStyle = 'rgba(255,200,0,0.6)';
  ctx.lineWidth = 2;
  ctx.setLineDash([5,5]);
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.lineTo(endX, endY);
  ctx.stroke();
  ctx.setLineDash([]);
}

function redrawWithGuide(){
  // Redraw scene with guide line for angle preview
  drawScene();
  if (!animating) drawGuide();
}

function showMessage(t){ msgEl.textContent = t; }

function startTimer(){
  turnStartTime = Date.now();
  updateTimer();
  if (timerInterval) clearInterval(timerInterval);
  timerInterval = setInterval(updateTimer, 100);
}

function updateTimer(){
  const elapsed = (Date.now() - turnStartTime) / 1000;
  timeRemaining = Math.max(0, timeLimit - elapsed);
  
  const timerEl = document.getElementById('timer');
  timerEl.textContent = `Zaman: ${timeRemaining.toFixed(1)}s`;
  
  // Time's up - auto switch turn
  if (timeRemaining <= 0) {
    clearInterval(timerInterval);
    if (!animating) {
      showMessage('Süre bitti!');
      switchTurn();
    }
  }
  
  // Change color based on time remaining
  if (timeRemaining < 5) {
    timerEl.style.color = '#d32f2f'; // red
  } else if (timeRemaining < 10) {
    timerEl.style.color = '#f57c00'; // orange
  } else {
    timerEl.style.color = '#1976d2'; // blue
  }
}

function stopTimer(){
  if (timerInterval) clearInterval(timerInterval);
}

function resetGame(){
  currentPlayer = 0;
  animating = false;
  stopTimer();
  angleIn.value = 45; powerIn.value = 60;
  angleVal.textContent = angleIn.value; powerVal.textContent = powerIn.value;
  turnEl.textContent = `Sıra: ${players[currentPlayer].name} (${currentPlayer===0?'Sol':'Sağ'})`;
  msgEl.textContent = '';
  randomizeWind();
  redrawWithGuide();
  startTimer();
}

function switchTurn(){
  currentPlayer = 1 - currentPlayer;
  turnEl.textContent = `Sıra: ${players[currentPlayer].name} (${currentPlayer===0?'Sol':'Sağ'})`;
  randomizeWind();
  redrawWithGuide();
  stopTimer();
  startTimer();
}

function pointInRect(px, py, rect){
  return px >= rect.x && px <= rect.x+rect.w && py >= rect.y && py <= rect.y+rect.h;
}

function shoot(){
  if (animating) return;
  animating = true;
  msgEl.textContent = '';

  const shooter = players[currentPlayer];
  const angleDeg = Number(angleIn.value);
  const angleRad = angleDeg * Math.PI / 180;
  const power = Number(powerIn.value);

  // scale power to velocity (px/s)
  const vscale = 4.5; // Increased from 3.0 for longer arrow range
  const initialWind = getDynamicWind(windTime);
  let vx = power * vscale * Math.cos(angleRad) * shooter.dir + initialWind; // add wind to horiz vel
  let vy = -power * vscale * Math.sin(angleRad); // up is negative

  // initial position (bow tip)
  let x = shooter.x + (shooter.dir === 1 ? shooter.w + 6 : -6);
  let y = shooter.y + 12;

  const g = 300; // gravity px/s^2
  const dt = 1/60;
  animStartTime = 0;

  function step(){
    animStartTime += dt;
    
    // physics with dynamic wind
    const dynamicWind = getDynamicWind(windTime + animStartTime);
    vy += g * dt;
    x += vx * dt + dynamicWind * dt * 0.1; // rüzgar etkisi
    y += vy * dt;

    drawScene();
    drawGuide(); // keep guide visible

    // draw arrow
    ctx.save();
    ctx.translate(x, y);
    const angle = Math.atan2(vy, vx);
    ctx.rotate(angle);
    ctx.fillStyle = '#222';
    ctx.fillRect(-8, -2, 16, 4);
    // arrow head
    ctx.beginPath(); ctx.moveTo(8,0); ctx.lineTo(12,3); ctx.lineTo(12,-3); ctx.fill();
    ctx.restore();

    // collisions
    // ground
    if (y > groundY) {
      animating = false; switchTurn(); return;
    }

    // wall
    if (pointInRect(x, y, wall)) {
      animating = false; switchTurn(); return;
    }

    // players
    for (let i=0;i<players.length;i++){
      const p = players[i];
      if (pointInRect(x,y, p)){
        // hit
        animating = false;
        const loser = i;
        const winner = 1 - loser;
        showMessage(`${players[winner].name} kazandı! (${players[loser].name} elendi)`);
        turnEl.textContent = 'Oyun bitti';
        return;
      }
    }

    // off-screen
    if (x < -50 || x > W+50 || y < -200) { animating = false; switchTurn(); return; }

    requestAnimationFrame(step);
  }

  requestAnimationFrame(step);
}

shootBtn.addEventListener('click', ()=>{
  shoot();
});

restartBtn.addEventListener('click', ()=>{
  resetGame();
});

// Spacebar to shoot
document.addEventListener('keydown', (e)=>{
  if (e.code === 'Space' && !animating) {
    e.preventDefault();
    shoot();
  }
});

// Wind update loop - continuous wind animation even when not flying
setInterval(()=>{
  windTime += 1/30; // update wind oscillation
  if (!animating) {
    updateWindDisplay();
  }
}, 1000/30);

// initial draw
resetGame();
