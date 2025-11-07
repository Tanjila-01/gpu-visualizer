//gpu-visualizer/gpu-visualizer/src/controls.js
export function setupControls({
  onShowMatrix, onShowMergeSort,
  setSize, setThreads, setSpeed,
  pause, step, play, reset, stop
}) {
  const controlsDiv = document.getElementById('controls');
  controlsDiv.innerHTML = `
    <button id="btnMatrix" class="active">Matrix Parallel</button>
    <button id="btnMergeSort">Merge Sort Parallel</button>
    <label>Size <input type="range" id="sizeSlider" min="4" max="16" value="8" /></label>
    <label>Threads <input type="range" id="threadSlider" min="2" max="16" value="8" /></label>
    <label>Speed <input type="range" id="speedSlider" min="1" max="10" value="5" /></label>
    <button id="pauseBtn">⏸ Pause</button>
    <button id="stepBtn">⏭ Step</button>
    <button id="playBtn">▶ Play</button>
    <button id="resetBtn">🔄 Reset</button>
    <button id="stopBtn">⏹️ Stop</button>
  `;
  
  document.getElementById('btnMatrix').onclick = () => { onShowMatrix(); setActive('btnMatrix'); };
  document.getElementById('btnMergeSort').onclick = () => { onShowMergeSort(); setActive('btnMergeSort'); };
  document.getElementById('sizeSlider').oninput = e => setSize(+e.target.value);
  document.getElementById('threadSlider').oninput = e => setThreads(+e.target.value);
  document.getElementById('speedSlider').oninput = e => setSpeed(+e.target.value);
  document.getElementById('pauseBtn').onclick = pause;
  document.getElementById('stepBtn').onclick = step;
  document.getElementById('playBtn').onclick = play;
  document.getElementById('resetBtn').onclick = reset;
  document.getElementById('stopBtn').onclick = stop;
  
  function setActive(id) {
    ['btnMatrix', 'btnMergeSort'].forEach(sid =>
      document.getElementById(sid).classList.remove('active')
    );
    document.getElementById(id).classList.add('active');
  }
}
