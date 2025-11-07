import * as THREE from 'three';
import gsap from 'gsap';

function bandColor(val, bands=[25,50,75,100], colors=['#2196F3','#43A047','#FFB300','#E53935','#3949AB']) {
  for (let i = 0; i < bands.length; i++) if (val <= bands[i]) return colors[i];
  return colors[colors.length-1];
}

function makeTextSprite(message, color, bgColor, fontSize = 270, weight = 'bold') {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.font = `${weight} ${fontSize}px Segoe UI, Arial, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = "#222";
  ctx.shadowBlur = 38;
  ctx.fillText(message, canvas.width / 2, canvas.height / 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  const spriteMaterial = new THREE.SpriteMaterial({ map: texture });
  const sprite = new THREE.Sprite(spriteMaterial);
  sprite.scale.set(7.8, 4.2, 1);
  return sprite;
}

// Side by side layout for screenshot
function formatMatrixRow(A, B, C) {
  return `
  <div style="display:flex;flex-direction:row;justify-content:center;align-items:flex-start;gap:28px;">
    <div>
      <strong style="color:#1565C0;font-size:22px;">Input Matrix A:</strong>
      <table style="margin-top:10px;border-collapse:collapse;font-family:monospace;font-size:32px;">
      ${A.map(row => `<tr>${row.map(val => `<td style="padding:18px 32px;text-align:center;border:2px solid #555;background:#e0edff;font-weight:800;color:#1976D2;">${val}</td>`).join('')}</tr>`).join('')}
      </table>
    </div>
    <div>
      <strong style="color:#1565C0;font-size:22px;">Input Matrix B:</strong>
      <table style="margin-top:10px;border-collapse:collapse;font-family:monospace;font-size:32px;">
      ${B.map(row => `<tr>${row.map(val => `<td style="padding:18px 32px;text-align:center;border:2px solid #555;background:#edffed;font-weight:800;color:#388E3C;">${val}</td>`).join('')}</tr>`).join('')}
      </table>
    </div>
    <div>
      <strong style="color:#388E3C;font-size:22px;">Result Matrix C:</strong>
      <table style="margin-top:10px;border-collapse:collapse;font-family:monospace;font-size:32px;">
      ${C.map(row => `<tr>${row.map(val => `<td style="padding:18px 32px;text-align:center;border:2px solid #666;background:#fff3e0;font-weight:900;color:#B71C1C;">${val}</td>`).join('')}</tr>`).join('')}
      </table>
    </div>
  </div>
  `;
}

export function setupMatrixVisualizer({
  size = 4, threads = 4, speed = 5, isPaused = false, updateChart = () => {}, theme, themeName
}) {
  document.querySelectorAll('canvas:not(#perfChart)').forEach(ele => ele.remove());
  document.body.style.background = theme.bg;

  // Sizing (side-by-side layout; tall blocks)
  let blockSize = Math.max(32, Math.min(70, 360/size));
  let pad = Math.max(9, Math.floor(80/size));
  let blockStart = -(size/2-0.5)*(blockSize+pad);

  // Info
  const infoPanel = document.getElementById('infoPanel');
  if (infoPanel) {
    infoPanel.innerHTML = `
      <div style="margin-bottom:18px;padding:14px;background:rgba(33,150,243,0.13);border-left:4px solid #2196F3;border-radius:4px;">
        <h3 style="margin:0 0 9px 0;color:#1565C0;font-size:23px;">Matrix Multiplication (A × B = C)</h3>
        <p style="margin:7px 0;font-size:18px;"><strong>Matrix Size:</strong> ${size}×${size}</p>
        <p style="margin:7px 0;font-size:18px;"><strong>Thread Count:</strong> ${threads} parallel threads</p>
        <p style="margin:7px 0;font-size:18px;"><strong>Status:</strong> <span id="calcStatus" style="color:#2E7D32;font-weight:800;">Ready</span></p>
      </div>
      <div id="matrixDisplay"></div>
    `;
  }
  document.getElementById('legend').innerHTML =
    `<b>Matrix Data Parallelism</b>
     `;

  // Matrices
  const A = Array.from({ length: size }, () => Array.from({ length: size }, () => Math.floor(Math.random() * 9 + 1)));
  const B = Array.from({ length: size }, () => Array.from({ length: size }, () => Math.floor(Math.random() * 9 + 1)));
  const C = Array.from({ length: size }, () => Array(size).fill(0));

  function updateMatrixDisplay(currentRow = -1, finished = false) {
    const matrixDisplay = document.getElementById('matrixDisplay');
    matrixDisplay.innerHTML =
      `<div style="display:flex;align-items:center;gap:44px;">
         ${formatMatrixRow(A, B, C)}
         <div id="blockPanel" style="margin-left:24px;">
           <div style="font-weight:900;font-size:27px;color:#1565C0;margin-bottom:12px;">Block Display:</div>
           <div id="blockRow"></div>
         </div>
       </div>` +
      (finished ? `<div style="margin:18px 0;color:#2E7D32;font-size:30px;font-weight:900;">Calculation Complete ✔</div>` : "");
    // Create colored blocks for result row
    const blockRow = document.getElementById('blockRow');
    blockRow.innerHTML = '';
    for (let i = 0; i < size; i++) {
      for (let j = 0; j < size; j++) {
        let val = C[i][j];
        let cellDiv = document.createElement('div');
        cellDiv.style.display = 'inline-block';
        cellDiv.style.width = blockSize + 'px';
        cellDiv.style.height = blockSize + 'px';
        cellDiv.style.borderRadius = '9px';
        cellDiv.style.background = bandColor(val, [25,50,75,100], ['#1976D2','#43A047','#FFB300','#E53935','#3949AB']);
        cellDiv.style.border = '3px solid #111';
        cellDiv.style.margin = '6px';
        cellDiv.style.textAlign = 'center';
        cellDiv.style.verticalAlign = 'middle';
        cellDiv.style.fontWeight = 'bold';
        cellDiv.style.fontSize = (blockSize*0.7)+'px';
        cellDiv.style.color = '#fff';
        cellDiv.innerText = val;
        blockRow.appendChild(cellDiv);
      }
    }
  }
  updateMatrixDisplay(-1);

  // NO 3D cube rendering in this layout (for screenshot row, use HTML)
  // Calculation logic
  let step = 0, animationPaused = isPaused, animationId = null, isFinished = false, stopped = false;

  function computeCell(i, j) {
    let sum = 0;
    for (let k = 0; k < size; ++k) sum += A[i][k] * B[k][j];
    return sum;
  }
  function performStep() {
    if (isFinished) return;
    const row = step % size;
    for (let j = 0; j < size; ++j) {
      C[row][j] = computeCell(row, j);
    }
    updateMatrixDisplay(row);
    if (step === size - 1) {
      setTimeout(() => {
        isFinished = true;
        updateMatrixDisplay(-1, true);
        animationPaused = true;
      }, 400);
    }
    let totalCells = size * size, cellsComputed = Math.min((step + 1) * size, totalCells), serialTime = cellsComputed * 0.15;
    let parallelTime = serialTime / Math.max(threads, 1), speedup = serialTime / parallelTime;
    updateChart(step, speedup, parallelTime, serialTime);
    step++;
  }
  function animate() {
    if (stopped || isFinished) return;
    if (!animationPaused) performStep();
    animationId = requestAnimationFrame(animate);
  }
  animate();

  return {
    pause: () => { animationPaused = true; },
    play: () => { if (!isFinished) animationPaused = false; },
    step: () => { if (animationPaused && !stopped && !isFinished) performStep(); },
    setSpeed: () => { },
    stop: () => { animationPaused = true; isFinished = true; }
  };
}
