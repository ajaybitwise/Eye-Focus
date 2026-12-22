// DOT/FOCUS — a dot-matrix companion + Pomodoro timer.

// ---------- Dot-matrix face ----------
const canvas = document.getElementById('faceCanvas');
const ctx = canvas.getContext('2d');
const faceStage = document.querySelector('.face-stage');

const face = {
  width: 640, height: 350, spacing: 5.5,
  blinkStart: -10000, nextBlink: 1600,
  pointerX: 0, pointerY: 0, targetX: 0, targetY: 0
};

function resizeCanvas() {
  const bounds = faceStage.getBoundingClientRect();
  const cssWidth = Math.max(280, Math.min(720, bounds.width - 8));
  const cssHeight = Math.max(250, Math.min(390, bounds.height - 8));
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(cssWidth * ratio);
  canvas.height = Math.round(cssHeight * ratio);
  canvas.style.width = `${cssWidth}px`;
  canvas.style.height = `${cssHeight}px`;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  face.width = cssWidth;
  face.height = cssHeight;
}

function ellipseValue(x, y, cx, cy, rx, ry) {
  const dx = (x - cx) / rx;
  const dy = (y - cy) / ry;
  return dx * dx + dy * dy;
}

function smoothStep(a, b, value) {
  const t = Math.max(0, Math.min(1, (value - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function blinkAmount(now) {
  const elapsed = now - face.blinkStart;
  // A quick close, tiny hold, and slightly slower reopen.
  const closeMs = 105, holdMs = 35, openMs = 145;
  if (elapsed < 0 || elapsed > closeMs + holdMs + openMs) return 0;
  if (elapsed < closeMs) return smoothStep(0, closeMs, elapsed);
  if (elapsed < closeMs + holdMs) return 1;
  return 1 - smoothStep(closeMs + holdMs, closeMs + holdMs + openMs, elapsed);
}

function drawFace(now) {
  const w = face.width, h = face.height;
  ctx.clearRect(0, 0, w, h);
  face.pointerX += (face.targetX - face.pointerX) * 0.085;
  face.pointerY += (face.targetY - face.pointerY) * 0.085;

  if (now > face.nextBlink) {
    face.blinkStart = now;
    // Occasionally do a quick double blink, like a living expression.
    const doubleBlink = Math.random() < 0.18;
    face.nextBlink = now + (doubleBlink ? 430 : 2600 + Math.random() * 2600);
    if (doubleBlink) face.doubleBlinkAt = now + 300;
  }
  if (face.doubleBlinkAt && now > face.doubleBlinkAt) {
    face.blinkStart = now;
    face.doubleBlinkAt = 0;
  }

  const blink = blinkAmount(now);
  const eyeOpen = Math.max(0.035, 1 - blink * 0.985);
  const eyeY = h * 0.405;
  const eyeOffset = w * 0.155;
  const eyeRx = w * 0.125;
  const eyeRy = h * 0.145;
  const centers = [w / 2 - eyeOffset, w / 2 + eyeOffset];
  const pupilX = face.pointerX * eyeRx * 0.34;
  const pupilY = face.pointerY * eyeRy * 0.25;

  // Soft neutral backlight; the face itself is made entirely of crisp dots.
  const halo = ctx.createRadialGradient(w/2, h*.46, 5, w/2, h*.46, w*.48);
  halo.addColorStop(0, 'rgba(255,255,255,0.075)');
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h);

  for (let y = 8; y < h - 7; y += face.spacing) {
    for (let x = 8; x < w - 7; x += face.spacing) {
      const head = ellipseValue(x, y, w*.5, h*.51, w*.365, h*.49);
      if (head > 1) continue;

      let light = 0.46 + (1 - head) * 0.38;
      // Subtle cheek and temple shading gives the dot portrait depth.
      const cheekL = ellipseValue(x,y,w*.31,h*.62,w*.105,h*.16);
      const cheekR = ellipseValue(x,y,w*.69,h*.62,w*.105,h*.16);
      if (cheekL < 1 || cheekR < 1) light *= 0.72;
      if (y < h*.17) light *= 0.78;

      // Two large, bright almond-shaped eyes with dark pupils.
      let inEye = false;
      for (let i = 0; i < centers.length; i++) {
        const cx = centers[i];
        const socket = ellipseValue(x,y,cx,eyeY,eyeRx*1.18,eyeRy*1.18);
        if (socket < 1) {
          inEye = true;
          const localY = (y-eyeY) / eyeRy;
          const eyeShape = ellipseValue(x,y,cx,eyeY,eyeRx,Math.max(2.2,eyeRy*eyeOpen));
          if (eyeShape < 1) {
            const px = cx + pupilX;
            const py = eyeY + pupilY;
            const iris = ellipseValue(x,y,px,py,eyeRx*.37,Math.max(2,eyeRy*eyeOpen*.53));
            const pupil = ellipseValue(x,y,px,py,eyeRx*.205,Math.max(2,eyeRy*eyeOpen*.37));
            const glint = ellipseValue(x,y,px-eyeRx*.10,py-eyeRy*.13,eyeRx*.075,Math.max(1.4,eyeRy*.10));
            light = iris < 1 ? (pupil < 1 ? 0.025 : 0.18) : 1;
            if (glint < 1) light = 1;
          } else {
            // Dark lid sweeps down over the eye as it closes.
            light = 0.035;
          }
          // A fine dark eyelid edge makes the blink read clearly.
          if (Math.abs(localY) > eyeOpen*.88 && Math.abs(localY) < eyeOpen*1.10) light = 0.035;
          break;
        }
      }

      // Eyebrows, nose bridge and a quiet curved mouth, all in the same dot grid.
      const browY = h*.235;
      if (Math.abs(y-browY) < h*.025 && (Math.abs(x-centers[0]) < eyeRx*.82 || Math.abs(x-centers[1]) < eyeRx*.82)) light = 0.98;
      if (ellipseValue(x,y,w*.5,h*.59,w*.025,h*.12) < 1) light *= .48;
      const mouthY = h*.79 + Math.pow((x-w*.5)/(w*.09),2)*h*.018;
      if (Math.abs(x-w*.5) < w*.09 && Math.abs(y-mouthY) < face.spacing*.75) light *= .10;

      const radius = inEye ? 2.0 : 1.65;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI*2);
      ctx.fillStyle = `rgba(245,247,248,${Math.max(.025,Math.min(1,light))})`;
      ctx.shadowBlur = inEye && light > .6 ? 3 : 0;
      ctx.shadowColor = 'rgba(255,255,255,.28)';
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }

  // Small neutral status dot below the face.
  ctx.beginPath();
  ctx.arc(w/2,h-5,1.8,0,Math.PI*2);
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.fill();
  requestAnimationFrame(drawFace);
}

function updatePointer(event) {
  const bounds = canvas.getBoundingClientRect();
  const x = (event.clientX-bounds.left)/bounds.width;
  const y = (event.clientY-bounds.top)/bounds.height;
  face.targetX = Math.max(-1,Math.min(1,(x-.5)*2));
  face.targetY = Math.max(-1,Math.min(1,(y-.5)*2));
}
canvas.addEventListener('pointermove',updatePointer);
canvas.addEventListener('pointerleave',()=>{face.targetX=0;face.targetY=0;});
window.addEventListener('resize',resizeCanvas);
resizeCanvas();
requestAnimationFrame(drawFace);

// ---------- Pomodoro timer ----------
const modes = {
  focus: { label: 'DEEP WORK', subtitle: 'TIME TO FOCUS', seconds: 25 * 60 },
  short: { label: 'SHORT BREAK', subtitle: 'TAKE A BREATHER', seconds: 5 * 60 },
  long: { label: 'LONG BREAK', subtitle: 'REST & RESET', seconds: 15 * 60 }
};

const timerDisplay = document.getElementById('timerDisplay');
const timerSubtitle = document.getElementById('timerSubtitle');
const modeTag = document.getElementById('modeTag');
const progressFill = document.getElementById('progressFill');
const startPauseButton = document.getElementById('startPauseButton');
const resetButton = document.getElementById('resetButton');
const modeButtons = document.querySelectorAll('.mode-button');
const taskInput = document.getElementById('taskInput');
const saveTaskButton = document.getElementById('saveTaskButton');
const taskHint = document.getElementById('taskHint');
const companionMessage = document.getElementById('companionMessage');
const footerStatus = document.getElementById('footerStatus');
const sessionCountElement = document.getElementById('sessionCount');
const focusMinutesElement = document.getElementById('focusMinutes');

let currentMode = 'focus';
let duration = modes[currentMode].seconds;
let remaining = duration;
let timerInterval = null;
let deadline = null;
let isRunning = false;

const savedStats = JSON.parse(localStorage.getItem('dotFocusStats') || '{"sessions":0,"minutes":0}');
let stats = {
  sessions: Number(savedStats.sessions) || 0,
  minutes: Number(savedStats.minutes) || 0
};

function formatTime(totalSeconds) {
  const safe = Math.max(0, Math.ceil(totalSeconds));
  const minutes = Math.floor(safe / 60).toString().padStart(2, '0');
  const seconds = (safe % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function updateTimerUI() {
  timerDisplay.textContent = formatTime(remaining);
  timerSubtitle.textContent = isRunning ? 'STAY IN THE ZONE' : modes[currentMode].subtitle;
  modeTag.textContent = modes[currentMode].label;
  const elapsed = duration - remaining;
  progressFill.style.width = `${Math.min(100, Math.max(0, (elapsed / duration) * 100))}%`;
  startPauseButton.innerHTML = isRunning
    ? 'Ⅱ <span>Pause</span>'
    : `▶ <span>${remaining === duration ? (currentMode === 'focus' ? 'Start focus' : 'Start break') : 'Resume'}</span>`;
  document.title = `${formatTime(remaining)} — DOT/FOCUS`;
}

function updateStats() {
  sessionCountElement.textContent = stats.sessions;
  focusMinutesElement.innerHTML = `${stats.minutes}<span class="stat-unit">m</span>`;
  localStorage.setItem('dotFocusStats', JSON.stringify(stats));
}

function stopTimer() {
  if (timerInterval) clearInterval(timerInterval);
  timerInterval = null;
  isRunning = false;
  deadline = null;
  updateTimerUI();
}

function finishTimer() {
  stopTimer();
  remaining = 0;
  updateTimerUI();

  if (currentMode === 'focus') {
    stats.sessions += 1;
    stats.minutes += Math.round(duration / 60);
    updateStats();
    companionMessage.textContent = 'Nice work. You completed a focus session.';
    footerStatus.textContent = 'FOCUS SESSION COMPLETE — TAKE A BREAK.';
    taskHint.textContent = 'Session complete. Take a short break or start another task.';
  } else {
    companionMessage.textContent = 'Break complete. Ready when you are.';
    footerStatus.textContent = 'BREAK COMPLETE — BACK TO YOUR NEXT SESSION.';
    taskHint.textContent = 'Break complete. Switch back to Focus when ready.';
  }

  // A small optional sound. It only runs after the user has interacted with the page.
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      const audio = new AudioContextClass();
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.frequency.value = 660;
      gain.gain.setValueAtTime(0.0001, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.08, audio.currentTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.35);
      oscillator.connect(gain);
      gain.connect(audio.destination);
      oscillator.start();
      oscillator.stop(audio.currentTime + 0.36);
      oscillator.onended = () => audio.close();
    }
  } catch (error) {
    // The timer still works if the browser blocks audio.
  }
}

function tick() {
  if (!deadline) return;
  remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  if (remaining <= 0) {
    finishTimer();
    return;
  }
  updateTimerUI();
}

function startTimer() {
  if (isRunning) return;
  if (remaining <= 0) remaining = duration;
  isRunning = true;
  deadline = Date.now() + remaining * 1000;
  companionMessage.textContent = currentMode === 'focus'
    ? 'Eyes on the goal. I will keep watch.'
    : 'Take it easy. Rest is part of the work.';
  footerStatus.textContent = currentMode === 'focus' ? 'FOCUS MODE ACTIVE.' : 'BREAK MODE ACTIVE.';
  timerInterval = setInterval(tick, 200);
  updateTimerUI();
}

function pauseTimer() {
  if (!isRunning) return;
  remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  stopTimer();
  companionMessage.textContent = 'Paused. Take your time, then continue.';
  footerStatus.textContent = 'TIMER PAUSED.';
}

function setMode(mode) {
  if (!modes[mode]) return;
  stopTimer();
  currentMode = mode;
  duration = modes[mode].seconds;
  remaining = duration;
  modeButtons.forEach(button => {
    const selected = button.dataset.mode === mode;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
  companionMessage.textContent = mode === 'focus'
    ? 'Ready for another focused session?'
    : 'A proper break helps your brain reset.';
  footerStatus.textContent = mode === 'focus' ? 'YOUR NEXT 25 MINUTES START HERE.' : 'A MOMENT TO RESET.';
  updateTimerUI();
}

startPauseButton.addEventListener('click', () => {
  if (isRunning) pauseTimer();
  else startTimer();
});

resetButton.addEventListener('click', () => {
  stopTimer();
  remaining = duration;
  companionMessage.textContent = 'Timer reset. Start when you are ready.';
  footerStatus.textContent = 'TIMER RESET.';
  updateTimerUI();
});

modeButtons.forEach(button => {
  button.setAttribute('aria-pressed', String(button.dataset.mode === currentMode));
  button.addEventListener('click', () => setMode(button.dataset.mode));
});

function saveTask() {
  const task = taskInput.value.trim();
  if (!task) {
    taskHint.textContent = 'Type a task first, then save it.';
    taskInput.focus();
    return;
  }
  localStorage.setItem('dotFocusTask', task);
  taskHint.textContent = `Current task: ${task}`;
  companionMessage.textContent = 'Got it. One task, one session. You have this.';
  footerStatus.textContent = 'TASK SAVED. READY TO FOCUS.';
}

saveTaskButton.addEventListener('click', saveTask);
taskInput.addEventListener('keydown', event => {
  if (event.key === 'Enter') saveTask();
});

// Restore the last task and locally saved session totals when the page opens.
const previousTask = localStorage.getItem('dotFocusTask');
if (previousTask) {
  taskInput.value = previousTask;
  taskHint.textContent = `Current task: ${previousTask}`;
}
updateStats();
updateTimerUI();
