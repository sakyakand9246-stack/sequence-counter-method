// Sequence Counter Control Unit - Ultimate Masterpiece Edition (Audio Fix)

let flipFlop = { Q: 0, Q_bar: 1 };
let extReset = 0;
let clockSignal = 0;
let counterValue = 0;
let MOD_K = 4;

let autoClock = false;
let statusMessage = "System Normal. Click 'START Pulse' or 'Guided Tour' to begin.";
let pulseStartActive = 0;
let showTable = true;

// Troubleshooting & Fault System
let currentFault = "None";

// Guided Tour Variables
let tourActive = false;
let tourStep = 0;
let tourTimer = 0;
const tourSteps = [
  { text: "🎬 Step 1: System Idle. Q=0, Q'=1. Clock signals are blocked at AND Gate.", action: () => pulseEnd() },
  { text: "🎬 Step 2: START Pulse applied! SR Flip-Flop SET (Q=1). Sequence activated.", action: () => pulseStart() },
  { text: "🎬 Step 3: Clock 1 arrives! Counter=0 -> CPU Executing: Fetch Instruction (O1)", action: () => pulseClock() },
  { text: "🎬 Step 4: Clock 2 arrives! Counter=1 -> CPU Executing: Decode Opcode (O2)", action: () => pulseClock() },
  { text: "🎬 Step 5: Clock 3 arrives! Counter=2 -> CPU Executing: ALU Operation (O3)", action: () => pulseClock() },
  { text: "🎬 Step 6: Clock 4 arrives! Counter=3 -> CPU Executing: Memory Writeback (O4)", action: () => pulseClock() },
  { text: "🎬 Step 7: END Pulse triggered! Flip-Flop RESET (Q=0), resetting counter to 0.", action: () => { pulseEnd(); tourActive = false; } }
];

// Micro-Operation Mapping Dictionary
const cpuMicroOps = {
  0: "O1: FETCH Instruction [PC -> MAR]",
  1: "O2: DECODE Opcode [IR -> Control Logic]",
  2: "O3: EXECUTE ALU Op [R1 + R2 -> ALU]",
  3: "O4: WRITEBACK Result [ALU -> Register]"
};

// UI Controls
let btnStart, btnEnd, btnClock, btnReset, btnAuto, btnTour;
let modSelect, speedSlider, faultSelect;

// Waveform Buffers
let waveformLength = 100;
let waveData = {
  Start: new Array(waveformLength).fill(0),
  Clock: new Array(waveformLength).fill(0),
  Reset: new Array(waveformLength).fill(0),
  O1: new Array(waveformLength).fill(0),
  O2: new Array(waveformLength).fill(0),
  O3: new Array(waveformLength).fill(0),
  O4: new Array(waveformLength).fill(0)
};

// Probe & Tooltip Variables
let probeData = null;
let tooltips = [];

// Native Web Audio Context (No p5.sound library required!)
let audioCtx;

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
}

function playSound(freq) {
  initAudio();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  
  let osc = audioCtx.createOscillator();
  let gain = audioCtx.createGain();
  
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
  
  gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.12);
  
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  
  osc.start();
  osc.stop(audioCtx.currentTime + 0.12);
}

function setup() {
  createCanvas(1100, 800);

  // UI Buttons
  btnStart = createButton('START');
  btnStart.position(15, 760);
  btnStart.mousePressed(pulseStart);

  btnEnd = createButton('END');
  btnEnd.position(80, 760);
  btnEnd.mousePressed(pulseEnd);

  btnClock = createButton('CLOCK');
  btnClock.position(135, 760);
  btnClock.mousePressed(pulseClock);

  btnReset = createButton('RESET');
  btnReset.position(205, 760);
  btnReset.mousePressed(pulseReset);

  btnAuto = createButton('Auto-Clock');
  btnAuto.position(270, 760);
  btnAuto.mousePressed(() => {
    autoClock = !autoClock;
    tourActive = false;
    statusMessage = autoClock ? "Auto-Clock activated." : "Auto-Clock paused.";
  });

  btnTour = createButton('🎬 Guided Tour');
  btnTour.position(360, 760);
  btnTour.style('background-color', '#ffc107');
  btnTour.mousePressed(startGuidedTour);

  createSpan(' Mod: ').position(475, 762).style('font-size', '11px').style('font-weight', 'bold');
  modSelect = createSelect();
  modSelect.position(510, 760);
  modSelect.option('Mod-4', 4);
  modSelect.option('Mod-8', 8);
  modSelect.changed(() => { MOD_K = parseInt(modSelect.value()); counterValue = 0; });

  createSpan(' Speed: ').position(575, 762).style('font-size', '11px').style('font-weight', 'bold');
  speedSlider = createSlider(10, 60, 30, 1);
  speedSlider.position(620, 762);
  speedSlider.style('width', '50px');

  createSpan(' 🐛 Fault: ').position(680, 762).style('font-size', '11px').style('font-weight', 'bold').style('color', '#d9534f');
  faultSelect = createSelect();
  faultSelect.position(730, 760);
  faultSelect.option('Normal Operation', 'None');
  faultSelect.option('AND Gate Stuck @ 0', 'AND_STUCK_0');
  faultSelect.option('OR Gate Stuck @ 1', 'OR_STUCK_1');
  faultSelect.option('Flip-Flop Failure', 'FF_BROKEN');
  faultSelect.changed(applyFault);
}

function startGuidedTour() {
  tourActive = true;
  tourStep = 0;
  tourTimer = millis();
  autoClock = false;
  tourSteps[0].action();
}

function applyFault() {
  currentFault = faultSelect.value();
  tourActive = false;
  counterValue = 0;
  flipFlop.Q = 0;
  flipFlop.Q_bar = 1;
  statusMessage = currentFault === 'None' ? "System Restored." : "⚠️ FAULT INJECTED! Troubleshoot the bug.";
}

function pulseStart() {
  playSound(600);
  if (currentFault === "FF_BROKEN") {
    statusMessage = "❌ FAULT DETECTED: SR Flip-Flop failed to SET!";
    return;
  }
  flipFlop.Q = 1;
  flipFlop.Q_bar = 0;
  pulseStartActive = 1;
  setTimeout(() => { pulseStartActive = 0; }, 200);
  if (!tourActive) statusMessage = "SR Flip-Flop SET (Q=1). Counter Enabled!";
  updateLogic();
}

function pulseEnd() {
  playSound(300);
  flipFlop.Q = 0;
  flipFlop.Q_bar = 1;
  if (!tourActive) statusMessage = "END signal received. SR Flip-Flop RESET (Q=0).";
  updateLogic();
}

function pulseReset() {
  playSound(250);
  extReset = 1;
  if (!tourActive) statusMessage = "External RESET pulse triggered!";
  updateLogic();
  setTimeout(() => { extReset = 0; updateLogic(); }, 300);
}

function pulseClock() {
  let andOutput = (flipFlop.Q && 1);
  if (currentFault === "AND_STUCK_0") andOutput = 0;

  if (andOutput === 1) {
    playSound(800);
    clockSignal = 1;
    counterValue = (counterValue + 1) % MOD_K;
    if (!tourActive) statusMessage = `Clock Pulse! Counter = ${counterValue}. Active: O${counterValue + 1}`;
  } else {
    playSound(200);
    clockSignal = 1;
    if (currentFault === "AND_STUCK_0") {
      statusMessage = "⚠️ ERROR: Clock pulsed, but AND gate output remains 0!";
    } else if (!tourActive) {
      statusMessage = "Clock Pulse blocked because Q=0. Click START!";
    }
  }
  setTimeout(() => { clockSignal = 0; }, 200);
}

function updateLogic() {
  let isResetHigh = (flipFlop.Q_bar === 1 || extReset === 1);
  if (currentFault === "OR_STUCK_1") isResetHigh = true;

  if (isResetHigh) {
    counterValue = 0;
  }
}

function recordWaveforms() {
  let o1 = (flipFlop.Q === 1 && counterValue === 0 && currentFault !== "OR_STUCK_1") ? 1 : 0;
  let o2 = (flipFlop.Q === 1 && counterValue === 1 && currentFault !== "OR_STUCK_1") ? 1 : 0;
  let o3 = (flipFlop.Q === 1 && counterValue === 2 && currentFault !== "OR_STUCK_1") ? 1 : 0;
  let o4 = (flipFlop.Q === 1 && counterValue === 3 && currentFault !== "OR_STUCK_1") ? 1 : 0;

  pushAndShift(waveData.Start, pulseStartActive);
  pushAndShift(waveData.Clock, clockSignal);
  pushAndShift(waveData.Reset, extReset);
  pushAndShift(waveData.O1, o1);
  pushAndShift(waveData.O2, o2);
  pushAndShift(waveData.O3, o3);
  pushAndShift(waveData.O4, o4);
}

function pushAndShift(arr, val) {
  arr.shift();
  arr.push(val);
}

function draw() {
  background(248, 249, 250);
  tooltips = [];
  probeData = null;

  if (tourActive && millis() - tourTimer > 2800) {
    tourStep++;
    if (tourStep < tourSteps.length) {
      statusMessage = tourSteps[tourStep].text;
      tourSteps[tourStep].action();
      tourTimer = millis();
    } else {
      tourActive = false;
    }
  }

  let speedInterval = max(5, 70 - speedSlider.value());
  if (autoClock && frameCount % speedInterval === 0) {
    pulseClock();
  }

  recordWaveforms();

  let rawAnd = (flipFlop.Q && clockSignal) ? 1 : 0;
  let andGateOutput = (currentFault === "AND_STUCK_0") ? 0 : rawAnd;
  let rawOr = (flipFlop.Q_bar || extReset) ? 1 : 0;
  let orGateOutput = (currentFault === "OR_STUCK_1") ? 1 : rawOr;

  fill(20); noStroke(); textSize(18); textStyle(BOLD); textAlign(CENTER, TOP);
  text("Sequence Counter Method Control Unit Visualization", width / 2, 10);
  textStyle(NORMAL); textAlign(LEFT, BASELINE);

  let bannerBg = tourActive ? color(255, 248, 220) : (currentFault === "None" ? color(230, 240, 255) : color(255, 230, 230));
  let bannerBorder = tourActive ? color(255, 180, 0) : (currentFault === "None" ? color(100, 150, 250) : color(220, 80, 80));
  
  fill(bannerBg); stroke(bannerBorder); strokeWeight(1.5);
  rect(15, 38, 1070, 34, 8);

  fill(20, 40, 100); noStroke(); textSize(12); textStyle(BOLD);
  text("Status: ", 28, 59);
  textStyle(NORMAL); text(statusMessage, 78, 59);

  drawBlock(90, 105, 90, 160, "SR Flip-Flop", "SR Flip-Flop: Controls execution state");
  fill(0); textSize(11);
  text("S", 100, 130); text("R", 100, 240); text("Q", 160, 130); text("Q'", 155, 240);

  drawGate(230, 125, 45, 35, "AND", "AND Gate: Gates clock signal");
  drawGate(230, 260, 45, 35, "OR", "OR Gate: Resets counter");

  drawBlock(340, 85, 125, 160, `Mod-${MOD_K}\nCounter`, `Mod-${MOD_K} Counter`);
  fill(0); textSize(12); textStyle(BOLD);
  text(`Val: ${counterValue}`, 380, 200); textStyle(NORMAL);

  drawBlock(340, 305, 125, 80, `${Math.log2(MOD_K)}:${MOD_K}\nDecoder`, "Decoder: Selects active output line");

  drawProbedLine(15, 130, 90, 130, pulseStartActive, "Start Line");
  drawProbedLine(15, 240, 90, 240, 0, "End Line");

  drawProbedLine(180, 130, 230, 130, flipFlop.Q, "Q Output");
  drawProbedLine(15, 150, 230, 150, clockSignal, "Clock Input");

  drawProbedLine(275, 140, 340, 140, andGateOutput, "AND Output");
  drawProbedLine(310, 140, 310, 345, andGateOutput, "Clock Bus");
  drawProbedLine(310, 345, 340, 345, andGateOutput, "Decoder Enable");

  drawProbedLine(180, 240, 200, 240, flipFlop.Q_bar, "Q' Output");
  drawProbedLine(200, 240, 200, 270, flipFlop.Q_bar, "Reset Wire");
  drawProbedLine(200, 270, 230, 270, flipFlop.Q_bar, "OR In");

  drawProbedLine(15, 285, 230, 285, extReset, "Reset Pulse");

  drawProbedLine(275, 275, 320, 275, orGateOutput, "OR Output");
  drawProbedLine(320, 275, 320, 220, orGateOutput, "Counter Reset");
  drawProbedLine(320, 220, 340, 220, orGateOutput, "Reset Wire");

  drawProbedLine(380, 245, 380, 305, flipFlop.Q, "Binary Out 0");
  drawProbedLine(420, 245, 420, 305, flipFlop.Q, "Binary Out 1");

  let stepX = min(28, 120 / MOD_K);
  let startX = 360 + (125 - (MOD_K - 1) * stepX) / 2;

  for (let i = 0; i < MOD_K; i++) {
    let active = (flipFlop.Q === 1 && counterValue === i && currentFault !== "OR_STUCK_1") ? 1 : 0;
    let xPos = startX + i * stepX;
    drawProbedLine(xPos, 385, xPos, 415, active, `Control O${i+1}`);
    fill(active ? color(0, 180, 80) : 100);
    noStroke(); textSize(10); textAlign(CENTER, TOP);
    text(`O${i+1}`, xPos, 418);
  }

  drawMicroOpsPanel(15, 450, 480, 290);
  drawWaveformWindow(510, 85, 270, 350);

  if (showTable) {
    drawTruthTable(795, 85, 290, 350);
  }

  renderLogicProbeOverlay();
  renderTooltips();
}

function drawMicroOpsPanel(x, y, w, h) {
  stroke(200); strokeWeight(1.5); fill(255);
  rect(x, y, w, h, 8);

  noStroke(); fill(40); textSize(12); textStyle(BOLD);
  textAlign(LEFT, TOP);
  text("🔀 CPU Micro-Operation Decoder View (Hardwired Control Unit)", x + 12, y + 10);
  textStyle(NORMAL);

  let opHeight = (h - 40) / MOD_K;
  for (let i = 0; i < MOD_K; i++) {
    let opY = y + 35 + i * opHeight;
    let isActive = (flipFlop.Q === 1 && counterValue === i && currentFault !== "OR_STUCK_1");

    fill(isActive ? color(220, 255, 230) : color(245));
    stroke(isActive ? color(0, 180, 80) : color(220));
    strokeWeight(isActive ? 2 : 1);
    rect(x + 10, opY, w - 20, opHeight - 6, 6);

    noStroke();
    fill(isActive ? color(0, 120, 40) : color(80));
    textSize(11);
    textStyle(isActive ? BOLD : NORMAL);
    let opText = cpuMicroOps[i] || `O${i+1}: Custom Control Signal Micro-Op ${i+1}`;
    text(opText, x + 20, opY + opHeight / 2 - 5);
  }
}

function drawProbedLine(x1, y1, x2, y2, state, nodeName) {
  strokeWeight(state ? 3 : 1.5);
  stroke(state ? color(0, 180, 80) : color(180));
  line(x1, y1, x2, y2);

  let d = distToSegment(mouseX, mouseY, x1, y1, x2, y2);
  if (d < 8) {
    probeData = {
      name: nodeName, state: state,
      voltage: state ? "5.0 V (HIGH)" : "0.0 V (LOW)"
    };
  }

  if (state === 1) {
    let speed = 0.06;
    let offset = (frameCount * speed) % 1;
    let numParticles = max(1, floor(dist(x1, y1, x2, y2) / 22));

    fill(0, 255, 120); noStroke();
    for (let i = 0; i < numParticles; i++) {
      let p = (offset + i / numParticles) % 1;
      circle(lerp(x1, x2, p), lerp(y1, y2, p), 5);
    }
  }
}

function renderLogicProbeOverlay() {
  if (probeData) {
    let pw = 170, ph = 75;
    let px = mouseX + 15, py = mouseY - 45;
    if (px + pw > width) px = mouseX - pw - 10;

    fill(20, 25, 35, 240); stroke(0, 220, 255); strokeWeight(1.5);
    rect(px, py, pw, ph, 6);

    noStroke(); fill(0, 220, 255); textSize(10); textStyle(BOLD); textAlign(LEFT, TOP);
    text(`🔍 PROBE: ${probeData.name}`, px + 8, py + 8);

    fill(255); textSize(10); textStyle(NORMAL);
    text(`Logic State: ${probeData.state}`, px + 8, py + 26);
    text(`Voltage: ${probeData.voltage}`, px + 8, py + 42);

    stroke(0, 255, 120); strokeWeight(1.5); noFill();
    let miniY = py + 62;
    beginShape();
    vertex(px + 110, miniY); vertex(px + 130, miniY);
    vertex(px + 130, probeData.state ? miniY - 10 : miniY);
    vertex(px + 155, probeData.state ? miniY - 10 : miniY);
    vertex(px + 155, miniY); vertex(px + 160, miniY);
    endShape();
  }
}

function drawBlock(x, y, w, h, label, tooltipText) {
  stroke(40); strokeWeight(2); fill(255); rect(x, y, w, h, 6);
  noStroke(); fill(30); textAlign(CENTER, CENTER); textSize(12); textStyle(BOLD);
  text(label, x + w / 2, y + h / 2 - 15); textStyle(NORMAL);
  registerTooltip(x, y, w, h, tooltipText);
}

function drawGate(x, y, w, h, type, tooltipText) {
  stroke(40); strokeWeight(2); fill(240, 245, 255); rect(x, y, w, h, 4);
  noStroke(); fill(0); textAlign(CENTER, CENTER); textStyle(BOLD);
  text(type, x + w / 2, y + h / 2); textStyle(NORMAL);
  registerTooltip(x, y, w, h, tooltipText);
}

function drawWaveformWindow(x, y, w, h) {
  stroke(200); strokeWeight(1.5); fill(255); rect(x, y, w, h, 8);
  noStroke(); fill(40); textSize(11); textStyle(BOLD); textAlign(LEFT, TOP);
  text("📈 Real-Time Waveforms", x + 10, y + 10); textStyle(NORMAL);

  let signals = ['Start', 'Clock', 'Reset', 'O1', 'O2', 'O3', 'O4'];
  let rowH = (h - 32) / signals.length;

  for (let i = 0; i < signals.length; i++) {
    let sigName = signals[i];
    let rowY = y + 32 + i * rowH;

    fill(60); textSize(9); textAlign(LEFT, CENTER); text(sigName, x + 8, rowY + rowH / 2);
    stroke(230); strokeWeight(1); line(x + 42, rowY + rowH - 4, x + w - 8, rowY + rowH - 4);

    stroke(sigName.startsWith('O') ? color(0, 160, 70) : color(40, 100, 220));
    strokeWeight(1.6); noFill();
    beginShape();
    let data = waveData[sigName];
    let stepX = (w - 50) / (waveformLength - 1);
    for (let j = 0; j < waveformLength; j++) {
      vertex((x + 42) + j * stepX, (data[j] === 1) ? (rowY + 4) : (rowY + rowH - 4));
    }
    endShape();
  }
}

function drawTruthTable(x, y, w, h) {
  stroke(200); strokeWeight(1.5); fill(255); rect(x, y, w, h, 8);
  noStroke(); fill(40); textSize(11); textStyle(BOLD); textAlign(LEFT, TOP);
  text("📊 State / Truth Table", x + 10, y + 10); textStyle(NORMAL);

  fill(240); rect(x + 5, y + 30, w - 10, 20);
  fill(0); textSize(10); textStyle(BOLD);
  text("Q", x + 15, y + 35); text("Count", x + 40, y + 35); text("Active Signal", x + 110, y + 35); textStyle(NORMAL);

  let rowsToDisplay = min(MOD_K, 8);
  let rowH = (h - 60) / (rowsToDisplay + 1);

  if (flipFlop.Q === 0) {
    fill(255, 230, 200); stroke(255, 150, 0); rect(x + 5, y + 55, w - 10, rowH - 2, 4);
  }
  noStroke(); fill(0); textSize(10);
  text("0", x + 15, y + 58); text("X (Reset)", x + 40, y + 58); text("None (All 0)", x + 110, y + 58);

  for (let i = 0; i < rowsToDisplay; i++) {
    let rowY = y + 55 + (i + 1) * rowH;
    if (flipFlop.Q === 1 && counterValue === i && currentFault !== "OR_STUCK_1") {
      fill(200, 245, 210); stroke(0, 180, 80); rect(x + 5, rowY, w - 10, rowH - 2, 4);
    }
    noStroke(); fill(0); textSize(10);
    text("1", x + 15, rowY + 3); text(`${i}`, x + 50, rowY + 3); text(`O${i+1} = 1`, x + 110, rowY + 3);
  }
}

function registerTooltip(x, y, w, h, textStr) {
  if (mouseX >= x && mouseX <= x + w && mouseY >= y && mouseY <= y + h) {
    tooltips.push({ x: mouseX + 12, y: mouseY + 12, text: textStr });
  }
}

function renderTooltips() {
  for (let tt of tooltips) {
    textSize(10);
    let tw = textWidth(tt.text) + 14, th = 22;
    fill(30, 30, 35, 230); stroke(255); strokeWeight(0.5); rect(tt.x, tt.y, tw, th, 4);
    fill(255); noStroke(); textAlign(LEFT, CENTER); text(tt.text, tt.x + 7, tt.y + th / 2);
  }
}

function distToSegment(px, py, x1, y1, x2, y2) {
  let l2 = (x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1);
  if (l2 === 0) return dist(px, py, x1, y1);
  let t = max(0, min(1, ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2));
  return dist(px, py, x1 + t * (x2 - x1), y1 + t * (y2 - y1));
}