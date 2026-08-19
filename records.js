'use strict';

const RECORDS_KEY = 'tetris.records';
const MAX_RECORDS = 5;
const MAX_NAME_LENGTH = 12;

function defaultRecordsData() {
  return { top5: [], bestCombo: 0, maxLines: 0 };
}

function loadRecordsData() {
  try {
    const raw = localStorage.getItem(RECORDS_KEY);
    if (!raw) return defaultRecordsData();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return defaultRecordsData();
    const top5 = Array.isArray(parsed.top5)
      ? parsed.top5.filter(r => r && typeof r.name === 'string' && typeof r.score === 'number')
      : [];
    return {
      top5,
      bestCombo: typeof parsed.bestCombo === 'number' && isFinite(parsed.bestCombo) ? parsed.bestCombo : 0,
      maxLines: typeof parsed.maxLines === 'number' && isFinite(parsed.maxLines) ? parsed.maxLines : 0,
    };
  } catch (e) {
    return defaultRecordsData();
  }
}

function saveRecordsData(data) {
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(data));
  } catch (e) {
    // localStorage unavailable (private mode / quota) — ignore, nothing to persist.
  }
}

function qualifies(data, score) {
  if (data.top5.length < MAX_RECORDS) return true;
  const min = Math.min(...data.top5.map(r => r.score));
  return score > min;
}

function qualifiesForTop5(score) {
  return qualifies(loadRecordsData(), score);
}

function addRecord(name, score, lines, combo, baseData) {
  const data = baseData || loadRecordsData();
  const cleanName = (name || '').trim().slice(0, MAX_NAME_LENGTH) || 'JUGADOR';
  const entry = { name: cleanName, score, lines, combo };
  data.top5.push(entry);
  data.top5.sort((a, b) => b.score - a.score);
  data.top5 = data.top5.slice(0, MAX_RECORDS);
  saveRecordsData(data);
  const index = data.top5.indexOf(entry);
  return { data, index };
}

function updateAggregateStats(combo, lines) {
  const data = loadRecordsData();
  let changed = false;
  if (typeof combo === 'number' && combo > data.bestCombo) {
    data.bestCombo = combo;
    changed = true;
  }
  if (typeof lines === 'number' && lines > data.maxLines) {
    data.maxLines = lines;
    changed = true;
  }
  if (changed) saveRecordsData(data);
  return data;
}

function renderRecordsTable(container, data, highlightIndex) {
  if (!container) return;
  container.textContent = '';

  if (!data.top5.length) {
    const empty = document.createElement('p');
    empty.className = 'records-empty';
    empty.textContent = 'Sin records todavía';
    container.appendChild(empty);
  } else {
    const table = document.createElement('table');
    table.className = 'records-table';
    data.top5.forEach((r, i) => {
      const row = document.createElement('tr');
      if (i === highlightIndex) row.classList.add('record-highlight');

      const pos = document.createElement('td');
      pos.className = 'records-pos';
      pos.textContent = `${i + 1}.`;

      const name = document.createElement('td');
      name.className = 'records-name';
      name.textContent = r.name;

      const score = document.createElement('td');
      score.className = 'records-score';
      score.textContent = (r.score || 0).toLocaleString();

      row.appendChild(pos);
      row.appendChild(name);
      row.appendChild(score);
      table.appendChild(row);
    });
    container.appendChild(table);
  }

  const stats = document.createElement('p');
  stats.className = 'records-stats';
  stats.textContent = `Mejor combo: ${data.bestCombo}  ·  Máx. líneas: ${data.maxLines}`;
  container.appendChild(stats);
}

function renderAllRecordsTables(highlightIndex) {
  const data = loadRecordsData();
  renderRecordsTable(document.getElementById('start-records-table'), data, -1);
  renderRecordsTable(document.getElementById('gameover-records-table'), data, typeof highlightIndex === 'number' ? highlightIndex : -1);
}

function resetRecordsWithConfirm() {
  if (!confirm('¿Seguro que quieres borrar todos los records? Esta acción no se puede deshacer.')) return;
  saveRecordsData(defaultRecordsData());
  renderAllRecordsTables(-1);
}

function hideGameOverRecordsUI() {
  const nameEntryEl = document.getElementById('name-entry');
  const gameoverRecordsEl = document.getElementById('gameover-records');
  if (nameEntryEl) nameEntryEl.classList.add('hidden');
  if (gameoverRecordsEl) gameoverRecordsEl.classList.add('hidden');
}

function handleGameOver(score, lines, combo) {
  const data = updateAggregateStats(combo, lines);

  const nameEntryEl = document.getElementById('name-entry');
  const gameoverRecordsEl = document.getElementById('gameover-records');
  const gameoverTableEl = document.getElementById('gameover-records-table');

  if (qualifies(data, score)) {
    nameEntryEl.classList.remove('hidden');
    gameoverRecordsEl.classList.add('hidden');

    const input = document.getElementById('name-input');
    const submit = document.getElementById('name-submit');
    input.value = '';

    const submitName = () => {
      const result = addRecord(input.value, score, lines, combo, data);
      nameEntryEl.classList.add('hidden');
      gameoverRecordsEl.classList.remove('hidden');
      renderRecordsTable(gameoverTableEl, result.data, result.index);
      renderRecordsTable(document.getElementById('start-records-table'), result.data, -1);
    };

    submit.onclick = submitName;
    input.onkeydown = e => {
      if (e.key === 'Enter') submitName();
    };
    setTimeout(() => input.focus(), 0);
  } else {
    nameEntryEl.classList.add('hidden');
    gameoverRecordsEl.classList.remove('hidden');
    renderRecordsTable(gameoverTableEl, data, -1);
  }
}

function submitPendingRecordIfNeeded() {
  const nameEntryEl = document.getElementById('name-entry');
  if (!nameEntryEl || nameEntryEl.classList.contains('hidden')) return;
  const submit = document.getElementById('name-submit');
  if (submit && typeof submit.onclick === 'function') submit.onclick();
}

function initRecordsUI() {
  renderRecordsTable(document.getElementById('start-records-table'), loadRecordsData(), -1);

  const playBtn = document.getElementById('play-btn');
  const startScreen = document.getElementById('start-screen');
  playBtn.addEventListener('click', () => {
    startScreen.classList.add('hidden');
    if (typeof init === 'function') init();
  });

  document.getElementById('reset-records-btn-start').addEventListener('click', resetRecordsWithConfirm);
  document.getElementById('reset-records-btn-gameover').addEventListener('click', resetRecordsWithConfirm);
}

initRecordsUI();
