//gpu-visualizer/gpu-visualizer/src/main.js
import { setupMatrixVisualizer } from './matrixVisualizer.js';
import { setupMergeSortVisualizer } from './mergeSortVisualizer.js';
import { setupControls } from './controls.js';
import { setupChart, updateChart, resetChart } from './statsChart.js';
import { themes } from './themes.js';

let currentTheme = themes.Material;
document.body.style.background = currentTheme.bg;

document.getElementById('themePicker').addEventListener('change', e => {
  currentTheme = themes[e.target.value];
  document.body.style.background = currentTheme.bg;
  state.currentMode === 'matrix' ? showMatrix() : showMergeSort();
});

let state = {
  size: 8, threads: 8, speed: 5,
  isPaused: false, currentVisualizer: null,
  currentMode: 'matrix'
};

setupChart();

function cleanup() {
  document.querySelectorAll('canvas:not(#perfChart)').forEach(ele => ele.remove());
  if (state.currentVisualizer && state.currentVisualizer.stop) state.currentVisualizer.stop();
  resetChart();
}

function showMatrix() {
  cleanup();
  state.currentMode = 'matrix';
  state.currentVisualizer = setupMatrixVisualizer({
    size: state.size, threads: state.threads, speed: state.speed,
    isPaused: state.isPaused, updateChart: updateChart,
    theme: currentTheme, themeName: document.getElementById('themePicker').value
  });
}

function showMergeSort() {
  cleanup();
  state.currentMode = 'mergesort';
  state.currentVisualizer = setupMergeSortVisualizer({
    size: state.size, threads: state.threads, speed: state.speed,
    isPaused: state.isPaused, updateChart: updateChart,
    theme: currentTheme, themeName: document.getElementById('themePicker').value
  });
}

function setSize(v)    { state.size = v; (state.currentMode === 'matrix' ? showMatrix : showMergeSort)(); }
function setThreads(v) { state.threads = v; (state.currentMode === 'matrix' ? showMatrix : showMergeSort)(); }
function setSpeed(v)   { state.speed = v; if (state.currentVisualizer && state.currentVisualizer.setSpeed) state.currentVisualizer.setSpeed(v); }
function pause()       { state.isPaused = true; if (state.currentVisualizer && state.currentVisualizer.pause) state.currentVisualizer.pause(); }
function play()        { state.isPaused = false; if (state.currentVisualizer && state.currentVisualizer.play) state.currentVisualizer.play(); }
function step()        { if (state.currentVisualizer && state.currentVisualizer.step) state.currentVisualizer.step(); }
function reset()       { (state.currentMode === 'matrix' ? showMatrix : showMergeSort)(); }
function stop()        { if (state.currentVisualizer && state.currentVisualizer.stop) state.currentVisualizer.stop(); }

setupControls({ 
  onShowMatrix: showMatrix, 
  onShowMergeSort: showMergeSort, 
  setSize, 
  setThreads, 
  setSpeed, 
  pause, 
  step, 
  play, 
  reset, 
  stop 
});

showMatrix();
