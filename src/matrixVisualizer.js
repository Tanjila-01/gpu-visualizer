import * as THREE from 'three';
import gsap from 'gsap';

function bandColor(
  val,
  bands = [25, 50, 75, 100],
  colors = ['#2196F3', '#43A047', '#FFB300', '#E53935', '#3949AB']
) {
  for (let i = 0; i < bands.length; i++) if (val <= bands[i]) return colors[i];
  return colors[colors.length - 1];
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
  ctx.shadowColor = '#222';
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

// Side‑by‑side layout, but responsive for larger matrices
function formatMatrixRow(A, B, C, size) {
  // Scale cell typography based on size
  const cellFont = size > 9 ? 18 : size > 7 ? 22 : 32;
  const cellPad  = size > 9 ? '6px 12px' : size > 7 ? '10px 18px' : '18px 32px';

  const makeTable = (matrix, bg, color) => `
    <table style="margin-top:10px;border-collapse:collapse;
                  font-family:monospace;font-size:${cellFont}px;">
      ${matrix
        .map(
          row =>
            `<tr>${row
              .map(
                val =>
                  `<td style="padding:${cellPad};text-align:center;border:1px solid #aaa;background:${bg};font-weight:800;color:${color};min-width:32px;">${val}</td>`
              )
              .join('')}</tr>`
        )
        .join('')}
    </table>
  `;

  return `
  <div style="
      display:flex;
      flex-direction:row;
      flex-wrap:wrap;          /* important: allows A/B/C to wrap on smaller width */
      justify-content:center;
      align-items:flex-start;
      gap:24px;
      max-width:100%;
    ">
    <div>
      <strong style="color:#1565C0;font-size:20px;">Input Matrix A:</strong>
      ${makeTable(A, '#e0edff', '#1976D2')}
    </div>
    <div>
      <strong style="color:#1565C0;font-size:20px;">Input Matrix B:</strong>
      ${makeTable(B, '#edffed', '#388E3C')}
    </div>
    <div>
      <strong style="color:#388E3C;font-size:20px;">Result Matrix C:</strong>
      ${makeTable(C, '#fff3e0', '#B71C1C')}
    </div>
  </div>
  `;
}

export function setupMatrixVisualizer({
  size = 4,
  threads = 4,
  speed = 5,
  isPaused = false,
  updateChart = () => {},
  theme,
  themeName
}) {
  // Clear previous canvases
  document.querySelectorAll('canvas:not(#perfChart)').forEach(ele => ele.remove());
  if (theme?.bg) document.body.style.background = theme.bg;

  // Block sizing (slightly smaller for big matrices)
  const blockSize = Math.max(26, Math.min(56, 320 / size));

  // Info panel
  const infoPanel = document.getElementById('infoPanel');
  if (infoPanel) {
    infoPanel.innerHTML = `
      <div style="margin-bottom:18px;padding:14px;
                  background:rgba(33,150,243,0.13);
                  border-left:4px solid #2196F3;border-radius:4px;">
        <h3 style="margin:0 0 9px 0;color:#1565C0;font-size:22px;">
          Matrix Multiplication (A × B = C)
        </h3>
        <p style="margin:7px 0;font-size:17px;">
          <strong>Matrix Size:</strong> ${size}×${size}
        </p>
        <p style="margin:7px 0;font-size:17px;">
          <strong>Thread Count:</strong> ${threads} parallel threads
        </p>
        <p style="margin:7px 0;font-size:17px;">
          <strong>Status:</strong>
          <span id="calcStatus" style="color:#2E7D32;font-weight:800;">Ready</span>
        </p>
      </div>
      <div id="matrixDisplay"></div>
    `;
  }

  const legend = document.getElementById('legend');
  if (legend) legend.innerHTML = `<b>Matrix Data Parallelism</b>`;

  // Matrices
  const A = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => Math.floor(Math.random() * 9 + 1))
  );
  const B = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => Math.floor(Math.random() * 9 + 1))
  );
  const C = Array.from({ length: size }, () => Array(size).fill(0));

  function updateMatrixDisplay(currentRow = -1, finished = false) {
    const matrixDisplay = document.getElementById('matrixDisplay');
    if (!matrixDisplay) return;

    matrixDisplay.innerHTML =
      `<div style="
            display:flex;
            align-items:flex-start;
            justify-content:center;
            flex-wrap:wrap;          /* whole section can wrap on smaller widths */
            gap:32px;
          ">
         ${formatMatrixRow(A, B, C, size)}
         <div id="blockPanel" style="min-width:180px;">
           <div style="font-weight:900;font-size:20px;color:#1565C0;margin-bottom:10px;">
             Block Display:
           </div>
           <div id="blockRow"
                style="display:flex;flex-wrap:wrap;max-width:200px;"></div>
         </div>
       </div>` +
      (finished
        ? `<div style="margin:18px 0;color:#2E7D32;
                       font-size:24px;font-weight:900;">
             Calculation Complete ✔
           </div>`
        : '');

    const blockRow = document.getElementById('blockRow');
    if (!blockRow) return;
    blockRow.innerHTML = '';

    for (let i = 0; i < size; i++) {
      for (let j = 0; j < size; j++) {
        const val = C[i][j];
        const cellDiv = document.createElement('div');
        cellDiv.style.display = 'inline-flex';
        cellDiv.style.justifyContent = 'center';
        cellDiv.style.alignItems = 'center';
        cellDiv.style.width = blockSize + 'px';
        cellDiv.style.height = blockSize + 'px';
        cellDiv.style.borderRadius = '8px';
        cellDiv.style.background = bandColor(val, [25, 50, 75, 100], [
          '#1976D2',
          '#43A047',
          '#FFB300',
          '#E53935',
          '#3949AB'
        ]);
        cellDiv.style.border = '2px solid #111';
        cellDiv.style.margin = '4px';
        cellDiv.style.fontWeight = 'bold';
        cellDiv.style.fontSize = blockSize * 0.6 + 'px';
        cellDiv.style.color = '#fff';
        cellDiv.innerText = val;
        blockRow.appendChild(cellDiv);
      }
    }
  }

  updateMatrixDisplay(-1);

  // Calculation logic (unchanged)
  let step = 0;
  let animationPaused = isPaused;
  let isFinished = false;
  let stopped = false;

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

    const totalCells = size * size;
    const cellsComputed = Math.min((step + 1) * size, totalCells);
    const serialTime = cellsComputed * 0.15;
    const parallelTime = serialTime / Math.max(threads, 1);
    const speedup = serialTime / parallelTime;
    updateChart(step, speedup, parallelTime, serialTime);

    step++;
  }

  function animate() {
    if (stopped || isFinished) return;
    if (!animationPaused) performStep();
    requestAnimationFrame(animate);
  }
  animate();

  return {
    pause: () => {
      animationPaused = true;
    },
    play: () => {
      if (!isFinished) animationPaused = false;
    },
    step: () => {
      if (animationPaused && !stopped && !isFinished) performStep();
    },
    setSpeed: () => {},
    stop: () => {
      animationPaused = true;
      isFinished = true;
      stopped = true;
    }
  };
}
