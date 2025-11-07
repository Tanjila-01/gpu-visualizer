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
  const width = 1120, height = 350; // Wider canvas for big trees!
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.style.background = "#fff";
  canvas.style.borderRadius = "14px";
  canvas.style.boxShadow = "0 3px 12px rgba(20,60,110,0.08)";
  visualBox.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  // Info
  const infoPanel = document.getElementById('infoPanel');
  if (infoPanel) {
    infoPanel.innerHTML = `
      <div style="margin-bottom:8px;padding:14px;background:rgba(33,150,243,0.11);border-left:4px solid #2196F3;border-radius:4px;">
        <h3 style="margin:0 0 9px 0;color:#1565C0;font-size:22px;">Merge Sort Tree (Animated)</h3>
        <p style="margin:5px 0;font-size:17px;"><strong>Array Size:</strong> ${size}</p>
        <p style="margin:5px 0;font-size:17px;"><strong>Status:</strong> <span id="sortStatus" style="color:#2E7D32;font-weight:800;">Ready</span></p>
      </div>
    `;
  }
  const matrixDisplay = document.getElementById('matrixDisplay');
  if (matrixDisplay) matrixDisplay.innerHTML = "";

  document.getElementById('legend').innerHTML =
    `<b>Merge Sort Tree Visualization</b><br>
     <span>- Unsorted array at top before animation</span>
     <br>- Sorted array at top after completion
     `;

  // Data
  const array = Array.from({ length: size }, () => Math.floor(Math.random() * 17 + 2));
  let animationPaused = isPaused, animationId = null, step = 0, done = false;

  // Tree
  function buildTree(arr, l, r, depth, nodes, layoutNodes) {
    if (!nodes[depth]) nodes[depth] = [];
    if (!layoutNodes[depth]) layoutNodes[depth] = [];
    if (r - l === 1) {
      nodes[depth].push({ l, r, arr: arr.slice(l, r), left: null, right: null });
      layoutNodes[depth].push({ arr: arr.slice(l, r), l, r });
      return nodes[depth][nodes[depth].length - 1];
    }
    let mid = Math.floor((l + r) / 2);
    let left = buildTree(arr, l, mid, depth + 1, nodes, layoutNodes);
    let right = buildTree(arr, mid, r, depth + 1, nodes, layoutNodes);
    let merged = [...left.arr, ...right.arr].sort((a, b) => a - b);
    nodes[depth].push({ l, r, arr: merged, left, right });
    layoutNodes[depth].push({ arr: merged, l, r });
    return nodes[depth][nodes[depth].length - 1];
  }
  const nodes = [], layoutNodes = [];
  buildTree(array, 0, array.length, 0, nodes, layoutNodes);

  let mergeSteps = [];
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
    ctx.font = "bold 18px Segoe UI,Arial";
    ctx.fillStyle = "#c62828";
    ctx.textAlign = "left";
    ctx.fillText(`Unsorted Array: [${array.join(', ')}]`, 18, 32);
    if (done && mergeSteps.length > 0) {
      ctx.fillStyle = "#2E7D32";
      ctx.font = "bold 21px Segoe UI,Arial";
      ctx.textAlign = "center";
      ctx.fillText(`Sorted Array: [${mergeSteps[0].merged.join(', ')}]`, width / 2, 56);
    }

    // Adaptive box/font size for leaf count
    const levels = layoutNodes.length;
    const nLeaf = layoutNodes[levels-1].length;
    const minBox = 28, minFont = 12, maxBox = 66, maxFont = 17;
    const boxW = Math.max(minBox, Math.min(maxBox, Math.floor((width-30)/(nLeaf+0.7))));
    const boxH = boxW * 0.45;
    const fontPx = Math.max(minFont, Math.floor(boxW * 0.26));
    const vgap = Math.max(7, Math.floor((height-65 - levels * boxH) / (levels + 2)));
    let positions = {};

    for (let d = levels - 1; d >= 0; d--) {
      const nodesOnLevel = layoutNodes[d];
      const hgap = (width - nodesOnLevel.length * boxW) / (nodesOnLevel.length + 1);
      for (let i = 0; i < nodesOnLevel.length; i++) {
        let x = hgap + i * (boxW + hgap) + boxW / 2;
        let y = vgap + d * (boxH + vgap) + boxH / 2 + 64;
        positions[`${d},${i}`] = { x, y };
        let bg = "#dae1f7";
        if (currentStep !== -1 && d === mergeSteps[currentStep].depth && i === mergeSteps[currentStep].idx) bg = "#1976d2";
        if (done && d === 0 && i === 0) bg = "#2E7D32";
        ctx.beginPath();
        ctx.roundRect(x - boxW / 2, y - boxH / 2, boxW, boxH, 7);
        ctx.fillStyle = bg;
        ctx.fill();
        ctx.strokeStyle = "#222";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#111";
        ctx.font = `bold ${fontPx}px Segoe UI,Arial`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(nodesOnLevel[i].arr.join(','), x, y);
      }
    }
    // Connect parent to children
    for (let d = 0; d < levels - 1; d++) {
      const nodesOnLevel = layoutNodes[d];
      for (let i = 0; i < nodesOnLevel.length; i++) {
        let myPos = positions[`${d},${i}`], childIdx = i * 2;
        let leftPos = positions[`${d + 1},${childIdx}`], rightPos = positions[`${d + 1},${childIdx + 1}`];
        if (leftPos) {
          ctx.beginPath();
          ctx.moveTo(myPos.x, myPos.y + boxH / 2);
          ctx.lineTo(leftPos.x, leftPos.y - boxH / 2);
          ctx.strokeStyle = "#c7a9ff"; ctx.lineWidth = 2; ctx.stroke();
        }
        if (rightPos) {
          ctx.beginPath();
          ctx.moveTo(myPos.x, myPos.y + boxH / 2);
          ctx.lineTo(rightPos.x, rightPos.y - boxH / 2);
          ctx.strokeStyle = "#c7a9ff"; ctx.lineWidth = 2; ctx.stroke();
        }
      }
    }
    if (currentStep !== -1 && currentStep < mergeSteps.length) {
      ctx.fillStyle = "#388e3c";
      ctx.font = "bold 16px Segoe UI,Arial";
      ctx.textAlign = "center";
      ctx.fillText(
        `Merging: [${mergeSteps[currentStep].left.join(', ')}] & [${mergeSteps[currentStep].right.join(', ')}]`,
        width / 2, 82
      );
      const stepNum = currentStep + 1;
      const mergeSize = mergeSteps[currentStep].merged.length;
      let serial = mergeSize * 0.18;
      let parallel = serial / Math.max(threads, 1);
      let speedup = serial / parallel;
      updateChart(stepNum, speedup, parallel, serial);
    }
    if (done) {
      const finalStep = mergeSteps.length;
      let serial = array.length * 0.18;
      let parallel = serial / Math.max(threads, 1);
      let speedup = serial / parallel;
      updateChart(finalStep, speedup, parallel, serial);
    }
  }

  let mergeStep = 0;
  function animateTree() {
    if (mergeStep >= mergeSteps.length) {
      done = true;
      drawTree(-1);
      let sortStatus = document.getElementById('sortStatus');
      if (sortStatus) {
        sortStatus.textContent = "Complete"; sortStatus.style.color = "#2E7D32";
      }
      return;
    }
    drawTree(mergeStep);
    animationId = setTimeout(() => {
      mergeStep += 1;
      if (!animationPaused) animateTree();
    }, Math.max(550, 1500 - speed * 120));
  }
  drawTree(mergeStep); // Unsorted initially
  setTimeout(() => { if (!animationPaused) animateTree(); }, 1000);

  return {
    pause: () => { animationPaused = true; if (animationId) clearTimeout(animationId); },
    play: () => { if (!done) { animationPaused = false; animateTree(); } },
    step: () => {
      if (animationPaused && mergeStep < mergeSteps.length) {
        mergeStep += 1; drawTree(mergeStep);
      }
    },
    stop: () => { animationPaused = true; done = true; if (animationId) clearTimeout(animationId); drawTree(-1); },
    setSpeed: v => { speed = v; }
  };
}
