export function setupMergeSortVisualizer({
  size = 13,
  threads = 2,
  speed = 5,
  isPaused = false,
  updateChart = () => {},
  theme,
  themeName
} = {}) {
  const visualBox = document.getElementById('visualBox');
  visualBox.innerHTML = '';

  // Larger canvas for clearer tree
  const width = 2000;
  const height = 620;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.style.background = '#ffffff';
  canvas.style.borderRadius = '14px';
  canvas.style.boxShadow = '0 3px 14px rgba(20,60,110,0.10)';
  canvas.style.display = 'block';
  canvas.style.margin = '0 auto'; // center canvas
  visualBox.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  // Info panel
  const infoPanel = document.getElementById('infoPanel');
  if (infoPanel) {
    infoPanel.innerHTML = `
      <div style="margin-bottom:8px;padding:14px;
                  background:rgba(33,150,243,0.11);
                  border-left:4px solid #2196F3;border-radius:4px;">
        <h3 style="margin:0 0 9px 0;color:#1565C0;font-size:22px;">
          Merge Sort Tree (Animated)
        </h3>
        <p style="margin:5px 0;font-size:17px;">
          <strong>Array Size:</strong> ${size}
        </p>
        <p style="margin:5px 0;font-size:17px;">
          <strong>Status:</strong>
          <span id="sortStatus" style="color:#2E7D32;font-weight:800;">Ready</span>
        </p>
      </div>
    `;
  }
  const matrixDisplay = document.getElementById('matrixDisplay');
  if (matrixDisplay) matrixDisplay.innerHTML = '';

  const legend = document.getElementById('legend');
  if (legend) {
    legend.innerHTML =
      `<b>Merge Sort Tree Visualization</b><br>
       <span>- Unsorted array at top before animation</span><br>
       <span>- Sorted array at top after completion</span>`;
  }

  // Data
  const array = Array.from({ length: size }, () => Math.floor(Math.random() * 17 + 2));
  let animationPaused = isPaused;
  let animationId = null;
  let done = false;

  // Build merge-sort tree
  function buildTree(arr, l, r, depth, nodes, layoutNodes) {
    if (!nodes[depth]) nodes[depth] = [];
    if (!layoutNodes[depth]) layoutNodes[depth] = [];

    if (r - l === 1) {
      nodes[depth].push({ l, r, arr: arr.slice(l, r), left: null, right: null });
      layoutNodes[depth].push({ arr: arr.slice(l, r), l, r });
      return nodes[depth][nodes[depth].length - 1];
    }

    const mid = Math.floor((l + r) / 2);
    const left = buildTree(arr, l, mid, depth + 1, nodes, layoutNodes);
    const right = buildTree(arr, mid, r, depth + 1, nodes, layoutNodes);
    const merged = [...left.arr, ...right.arr].sort((a, b) => a - b);

    nodes[depth].push({ l, r, arr: merged, left, right });
    layoutNodes[depth].push({ arr: merged, l, r });
    return nodes[depth][nodes[depth].length - 1];
  }

  const nodes = [];
  const layoutNodes = [];
  buildTree(array, 0, array.length, 0, nodes, layoutNodes);

  // Merge steps for animation
  const mergeSteps = [];
  function listMerges(node, depth = 0, idx = 0) {
    if (node.left && node.right) {
      mergeSteps.push({
        depth,
        idx,
        left: node.left.arr,
        right: node.right.arr,
        merged: node.arr
      });
      listMerges(node.left, depth + 1, idx * 2);
      listMerges(node.right, depth + 1, idx * 2 + 1);
    }
  }
  listMerges(nodes[0][0]);

  function drawTree(currentStep = -1) {
    ctx.clearRect(0, 0, width, height);

    // Top labels
    ctx.font = 'bold 18px Segoe UI,Arial';
    ctx.fillStyle = '#c62828';
    ctx.textAlign = 'left';
    ctx.fillText(`Unsorted Array: [${array.join(', ')}]`, 24, 32);

    if (done && mergeSteps.length > 0) {
      ctx.fillStyle = '#2E7D32';
      ctx.font = 'bold 20px Segoe UI,Arial';
      ctx.textAlign = 'center';
      ctx.fillText(
        `Sorted Array: [${mergeSteps[0].merged.join(', ')}]`,
        width / 2,
        60
      );
    }

    const levels = layoutNodes.length;

    const baseBoxW = 100;
    const boxH = 45;
    const baseFontPx = 18;

    const topOffset = 150;
    const availableHeight = height - topOffset - 30;
    const vgap = Math.max(34, Math.floor((availableHeight - levels * boxH) / (levels + 1)));

    const positions = {};
    const baseGapX = 38;
    const maxRowWidth = width - 40; // keep margins

    // Draw nodes level by level (bottom up)
    for (let d = levels - 1; d >= 0; d--) {
      const nodesOnLevel = layoutNodes[d];

      const labels = nodesOnLevel.map(n => n.arr.join(','));
      ctx.font = `bold ${baseFontPx}px Segoe UI,Arial`;
      const labelWidths = labels.map(l => ctx.measureText(l).width);

      // Initial widths and total row width
      const levelBoxW = labelWidths.map(w => Math.max(baseBoxW, w + 24));
      let totalRowWidth =
        levelBoxW.reduce((a, b) => a + b, 0) +
        baseGapX * (nodesOnLevel.length - 1);

      // If too wide, scale down widths and gaps + font
      let scale = 1;
      if (totalRowWidth > maxRowWidth) {
        scale = maxRowWidth / totalRowWidth;
        for (let i = 0; i < levelBoxW.length; i++) {
          levelBoxW[i] *= scale;
        }
        totalRowWidth = maxRowWidth;
      }
      const gapX = baseGapX * scale;
      const fontPx = baseFontPx * scale;

      const startX = (width - totalRowWidth) / 2;
      let currentX = startX;

      for (let i = 0; i < nodesOnLevel.length; i++) {
        const w = levelBoxW[i];
        const x = currentX + w / 2;
        const y = topOffset + d * (boxH + vgap) + boxH / 2;

        positions[`${d},${i}`] = { x, y, boxW: w, boxH };

        let bg = '#e0e4f5';
        if (
          currentStep !== -1 &&
          d === mergeSteps[currentStep].depth &&
          i === mergeSteps[currentStep].idx
        ) {
          bg = '#1976D2';
        }
        if (done && d === 0 && i === 0) {
          bg = '#2E7D32';
        }

        ctx.beginPath();
        ctx.roundRect(x - w / 2, y - boxH / 2, w, boxH, 7);
        ctx.fillStyle = bg;
        ctx.fill();
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.fillStyle = bg === '#1976D2' || bg === '#2E7D32' ? '#ffffff' : '#111';
        ctx.font = `bold ${fontPx}px Segoe UI,Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(labels[i], x, y);

        currentX += w + gapX;
      }
    }

    // Draw connector lines with gap and V-shape
    const lineGap = 14;
    ctx.strokeStyle = '#c7a9ff';
    ctx.lineWidth = 2.5;

    const levelsCount = levels;
    for (let d = 0; d < levelsCount - 1; d++) {
      const nodesOnLevel = layoutNodes[d];
      for (let i = 0; i < nodesOnLevel.length; i++) {
        const parent = positions[`${d},${i}`];
        const left = positions[`${d + 1},${i * 2}`];
        const right = positions[`${d + 1},${i * 2 + 1}`];

        if (left) {
          const px = parent.x;
          const py = parent.y + parent.boxH / 2 + lineGap;
          const lx = left.x;
          const ly = left.y - left.boxH / 2 - lineGap;
          const midY = py + (ly - py) * 0.35;

          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo((px + lx) / 2, midY);
          ctx.lineTo(lx, ly);
          ctx.stroke();
        }
        if (right) {
          const px = parent.x;
          const py = parent.y + parent.boxH / 2 + lineGap;
          const rx = right.x;
          const ry = right.y - right.boxH / 2 - lineGap;
          const midY = py + (ry - py) * 0.35;

          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo((px + rx) / 2, midY);
          ctx.lineTo(rx, ry);
          ctx.stroke();
        }
      }
    }

    // Current merge text + chart update
    if (currentStep !== -1 && currentStep < mergeSteps.length) {
      const stepInfo = mergeSteps[currentStep];
      ctx.fillStyle = '#388E3C';
      ctx.font = 'bold 16px Segoe UI,Arial';
      ctx.textAlign = 'center';
      ctx.fillText(
        `Merging: [${stepInfo.left.join(', ')}] & [${stepInfo.right.join(', ')}]`,
        width / 2,
        topOffset - 20
      );

      const stepNum = currentStep + 1;
      const mergeSize = stepInfo.merged.length;
      const serial = mergeSize * 0.18;
      const parallel = serial / Math.max(threads, 1);
      const speedup = serial / parallel;
      updateChart(stepNum, speedup, parallel, serial);
    }

    if (done) {
      const finalStep = mergeSteps.length;
      const serial = array.length * 0.18;
      const parallel = serial / Math.max(threads, 1);
      const speedup = serial / parallel;
      updateChart(finalStep, speedup, parallel, serial);
    }
  }

  // Animation control
  let mergeStep = 0;

  function animateTree() {
    if (mergeStep >= mergeSteps.length) {
      done = true;
      drawTree(-1);
      const sortStatus = document.getElementById('sortStatus');
      if (sortStatus) {
        sortStatus.textContent = 'Complete';
        sortStatus.style.color = '#2E7D32';
      }
      return;
    }

    drawTree(mergeStep);
    animationId = setTimeout(() => {
      mergeStep += 1;
      if (!animationPaused) animateTree();
    }, Math.max(550, 1500 - speed * 120));
  }

  // Initial draw
  drawTree(mergeStep);
  setTimeout(() => {
    if (!animationPaused) animateTree();
  }, 1000);

  return {
    pause: () => {
      animationPaused = true;
      if (animationId) clearTimeout(animationId);
    },
    play: () => {
      if (!done) {
        animationPaused = false;
        animateTree();
      }
    },
    step: () => {
      if (animationPaused && mergeStep < mergeSteps.length) {
        mergeStep += 1;
        drawTree(mergeStep);
      }
    },
    stop: () => {
      animationPaused = true;
      done = true;
      if (animationId) clearTimeout(animationId);
      drawTree(-1);
    },
    setSpeed: v => {
      speed = v;
    }
  };
}
