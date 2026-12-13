const stations = [
  { id: 'Dows Lake', name: "Dow's Lake", color: '#007d78' },
  { id: 'Fifth Avenue', name: 'Fifth Avenue', color: '#385dd1' },
  { id: 'NAC', name: 'NAC', color: '#a03c85' }
];
const byId = id => document.getElementById(id);
const clock = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Toronto', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
});
const date = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Toronto', month: 'short', day: 'numeric'
});

for (const station of stations) {
  const label = document.createElement('span');
  label.textContent = station.name;
  label.style.setProperty('--line', station.color);
  byId('legend').append(label);
}

function showCards(latest) {
  byId('cards').replaceChildren();
  let current = 0;
  for (const station of stations) {
    const row = latest.find(item => item.location === station.id);
    const card = byId('card').content.cloneNode(true);
    card.querySelector('h2').textContent = station.name;
    const badge = card.querySelector('strong');
    badge.textContent = row?.safetyStatus || 'No data';
    if (row) badge.className = row.safetyStatus;
    card.querySelector('b').textContent = row ? row.avgIceThickness.toFixed(1) : '—';
    const values = card.querySelectorAll('dd');
    values[0].textContent = row ? row.avgSurfaceTemperature.toFixed(1) + ' °C' : '—';
    values[1].textContent = row ? row.avgExternalTemperature.toFixed(1) + ' °C' : '—';
    values[2].textContent = row ? row.maxSnowAccumulation.toFixed(1) + ' cm' : '—';
    const note = card.querySelector('small');
    if (row) {
      const end = new Date(row.timestamp);
      // Two missed windows means the last reading may be out of date.
      const stale = Date.now() - end.getTime() > 10 * 60 * 1000;
      if (!stale) current++;
      note.textContent = (stale ? 'Older reading · ' : 'Window ended · ') +
        date.format(end) + ', ' + clock.format(end);
    } else {
      note.textContent = 'Waiting for the first reading';
    }
    byId('cards').append(card);
  }
  const overall = ['Unsafe', 'Caution', 'Safe'].find(status =>
    latest.some(row => row.safetyStatus === status));
  byId('status').textContent = current === stations.length
    ? 'Overall status: ' + overall + ' · All 3 locations reporting'
    : 'Overall status unavailable · ' + current + ' of 3 locations have recent readings';
}

function plot(id, rows, field) {
  Chart.getChart(id)?.destroy();
  if (!rows.length) return;
  const times = [...new Set(rows.map(row => row.timestamp))].sort();
  const datasets = stations.map((station, index) => ({
    label: station.name,
    borderColor: station.color,
    backgroundColor: station.color,
    pointStyle: ['circle', 'rect', 'triangle'][index],
    data: times.map(time => {
      const reading = rows.find(row => row.location === station.id && row.timestamp === time);
      return reading ? Number(reading[field].toFixed(2)) : null;
    })
  }));
  new Chart(byId(id), {
    type: 'line',
    data: { labels: times.map(time => clock.format(new Date(time))), datasets },
    options: {
      animation: false, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { x: { grid: { display: false } } }
    }
  });
}

async function refresh() {
  try {
    const response = await fetch('/api/readings', { signal: AbortSignal.timeout(25000) });
    if (!response.ok) throw new Error('Readings unavailable');
    const { latest, history } = await response.json();
    showCards(latest);
    byId('charts').hidden = !history.length;
    byId('empty').hidden = history.length > 0;
    plot('ice', history, 'avgIceThickness');
    plot('temp', history, 'avgSurfaceTemperature');
    byId('checked').textContent = 'Checked at ' + clock.format(new Date()) + ' · Refreshes every 30 seconds';
  } catch {
    byId('status').textContent = 'Update failed. Displayed readings may be outdated. Retrying in 30 seconds.';
  }
}

refresh();
setInterval(refresh, 30000);
