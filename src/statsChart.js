//gpu-visualizer/gpu-visualizer/src/statsChart.js
import Chart from 'chart.js/auto';
let chart, data, ctx;
export function setupChart() {
  const canvas = document.getElementById('perfChart');
  if (!canvas) { console.error('Canvas #perfChart not found in DOM'); return; }
  ctx = canvas.getContext('2d');
  data = {
    labels: [],
    datasets: [
      { label: 'Speedup', data: [], borderColor: '#43ea6c', backgroundColor: 'rgba(67,234,108,0.13)', fill:true, tension:0.5 },
      { label: 'Parallel Time', data: [], borderColor: '#39ff14', backgroundColor: 'rgba(57,255,20,0.13)', fill:true, tension:0.5 },
      { label: 'Serial Time', data: [], borderColor: '#FFD166', backgroundColor: 'rgba(255,209,102,0.10)', fill:true, tension:0.5 }
    ]
  };
  chart = new Chart(ctx, {
    type: 'line',
    data: data,
    options: {
      responsive: false, maintainAspectRatio: false,
      animation: { duration: 270 },
      scales: { x: { display:true, title: { display:true, text:'Step' }}, y: { beginAtZero:true, title: {display:true, text:'Value'}} },
      plugins: { legend: { display:true, position:'top' }, tooltip: { mode:'index', intersect:false } }
    }
  });
}
export function updateChart(step, speedup, pTime, sTime) {
  if (data.labels.length > 20) {
    data.labels.shift();
    data.datasets.forEach(ds => ds.data.shift());
  }
  data.labels.push(step.toString());
  data.datasets[0].data.push(Number(speedup).toFixed(2));
  data.datasets[1].data.push(Number(pTime).toFixed(2));
  data.datasets[2].data.push(Number(sTime).toFixed(2));
  chart.update('none');
}
export function resetChart() {
  data.labels = [];
  data.datasets.forEach(ds => ds.data = []);
  chart.update();
}
