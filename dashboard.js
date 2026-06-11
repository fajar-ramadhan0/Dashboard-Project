// ============================================================
//  KONFIGURASI — Ganti Sheet GID jika berbeda
// ============================================================
const EVOTY_ID = '1W10NN9A0DJmMOvpL7dvr4p2g1BfD6sudpk58VOrZf_Q';
const HAUS_ID  = '19om5I4YvldCgbpJBkvaTDszEw1jF-8Hlv3VOURXneLo';

const GID_EVOTY_TRACKER  = '960097826';
const GID_EVOTY_DAILY    = '800490887';
const GID_EVOTY_ISSUELOG = '207871525';
const GID_HAUS_TRACKER   = '2091121166';

// ============================================================
//  SIMPAN DATA GLOBAL (supaya expand bisa akses)
// ============================================================
window._data = {
  evotyItems: [],
  hausFiltered: [],
};

// ============================================================
//  FETCH DATA DARI GOOGLE SHEETS (format CSV via gviz)
// ============================================================
async function fetchSheet(spreadsheetId, gid) {
  const url = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv&gid=${gid}`;
  const res  = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const text = await res.text();
  return parseCSV(text);
}

function parseCSV(text) {
  const rows = [];
  const lines = text.split('\n');
  for (let line of lines) {
    if (!line.trim()) continue;
    const cols = [];
    let cur = '', inQ = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"') { inQ = !inQ; }
      else if (c === ',' && !inQ) { cols.push(cur.trim()); cur = ''; }
      else { cur += c; }
    }
    cols.push(cur.trim());
    rows.push(cols);
  }
  return rows;
}

function clean(v) { return (v || '').replace(/^"|"$/g, '').trim(); }

// ============================================================
//  HELPERS UI
// ============================================================
function statusDot(status) {
  const s = (status || '').toLowerCase();
  if (s.includes('finish') || s.includes('solved') || s.includes('close') || s.includes('selesai')) return '<span class="dot finish"></span>';
  if (s.includes('not completed')) return '<span class="dot open"></span>';
  if (s.includes('progress') || s.includes('on progress') || s.includes('open')) return '<span class="dot progress"></span>';
  if (s.includes('pending')) return '<span class="dot pending"></span>';
  return '<span class="dot notstart"></span>';
}

function badgeClass(status) {
  const s = (status || '').toLowerCase();
  if (s.includes('finish') || s.includes('solved') || s.includes('close')) return 'finish';
  if (s.includes('progress') || s.includes('open')) return 'progress';
  return 'notstart';
}

function showToast(msg, type = 'success') {
  const t = document.getElementById('toast');
  t.textContent = (type === 'success' ? '✅ ' : '❌ ') + msg;
  t.className = `show ${type}`;
  setTimeout(() => t.className = '', 3000);
}

// ============================================================
//  EXPAND KARTU — tampilkan list data di bawah metric grid
// ============================================================
function toggleCardExpand(cardKey, title, color) {
  const expandEl = document.getElementById(`expand-${cardKey}`);
  const cardEl   = document.querySelector(`[data-card="${cardKey}"]`);

  // Tutup semua expand lain dulu
  document.querySelectorAll('.metrics-expand').forEach(el => {
    if (el.id !== `expand-${cardKey}`) {
      el.classList.remove('open');
    }
  });
  document.querySelectorAll('.metric-card').forEach(el => {
    if (el.dataset.card !== cardKey) el.classList.remove('active-card');
  });

  // Toggle expand ini
  const isOpen = expandEl.classList.toggle('open');
  cardEl.classList.toggle('active-card', isOpen);

  if (isOpen) {
    renderExpandTable(cardKey, title, color);
    // Scroll ke expand panel
    setTimeout(() => expandEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 100);
  }
}

function closeExpand(cardKey) {
  document.getElementById(`expand-${cardKey}`).classList.remove('open');
  document.querySelector(`[data-card="${cardKey}"]`)?.classList.remove('active-card');
}

function renderExpandTable(cardKey, title, color) {
  const expandEl = document.getElementById(`expand-${cardKey}`);

  let headers = [];
  let rows = [];

  // ---- EVOTY cards ----
  if (cardKey === 'evoty-total') {
    headers = ['Nama Pekerjaan', 'Status', 'Progress', 'Remark'];
    rows = window._data.evotyItems.map(i => [
      i.name,
      `${statusDot(i.status)}${i.status}`,
      `${i.pct}%`,
      i.remark || '—'
    ]);
  } else if (cardKey === 'evoty-finish') {
    headers = ['Nama Pekerjaan', 'Status', 'Progress', 'Remark'];
    rows = window._data.evotyItems.filter(i => /finish/i.test(i.status)).map(i => [
      i.name, `${statusDot(i.status)}${i.status}`, `${i.pct}%`, i.remark || '—'
    ]);
  } else if (cardKey === 'evoty-progress') {
    headers = ['Nama Pekerjaan', 'Status', 'Progress', 'Remark'];
    rows = window._data.evotyItems.filter(i => /on progress/i.test(i.status)).map(i => [
      i.name, `${statusDot(i.status)}${i.status}`, `${i.pct}%`, i.remark || '—'
    ]);
  } else if (cardKey === 'evoty-notstart') {
    headers = ['Nama Pekerjaan', 'Status', 'Progress', 'Remark'];
    rows = window._data.evotyItems.filter(i => /not start/i.test(i.status)).map(i => [
      i.name, `${statusDot(i.status)}${i.status}`, `${i.pct}%`, i.remark || '—'
    ]);

  // ---- HAUS cards ----
  } else if (cardKey === 'haus-total') {
    headers = ['No Ticket', 'Nama Store', 'Tipe Issue', 'Detail Problem', 'PIC', 'Status', 'Tanggal'];
    rows = window._data.hausFiltered.map(r => [
      clean(r[0]), clean(r[1]), clean(r[2]), clean(r[3]), clean(r[4]),
      `${statusDot(clean(r[6]) || clean(r[5]))}${clean(r[6]) || clean(r[5])}`,
      clean(r[7])
    ]);
  } else if (cardKey === 'haus-solved') {
    headers = ['No Ticket', 'Nama Store', 'Tipe Issue', 'Detail Problem', 'PIC', 'Status', 'Tanggal'];
    rows = window._data.hausFiltered
      .filter(r => /solved|selesai|close/i.test(r.join(' ')))
      .map(r => [
        clean(r[0]), clean(r[1]), clean(r[2]), clean(r[3]), clean(r[4]),
        `${statusDot(clean(r[6]) || clean(r[5]))}${clean(r[6]) || clean(r[5])}`,
        clean(r[7])
      ]);
  } else if (cardKey === 'haus-notcompleted') {
    headers = ['No Ticket', 'Nama Store', 'Tipe Issue', 'Detail Problem', 'PIC', 'Status', 'Tanggal'];
    rows = window._data.hausFiltered
      .filter(r => /not completed/i.test(r.join(' ')))
      .map(r => [
        clean(r[0]), clean(r[1]), clean(r[2]), clean(r[3]), clean(r[4]),
        `${statusDot(clean(r[6]) || clean(r[5]))}${clean(r[6]) || clean(r[5])}`,
        clean(r[7])
      ]);
  } else if (cardKey === 'haus-pending') {
    headers = ['No Ticket', 'Nama Store', 'Tipe Issue', 'Detail Problem', 'PIC', 'Status', 'Tanggal'];
    rows = window._data.hausFiltered
      .filter(r => /pending/i.test(r.join(' ')))
      .map(r => [
        clean(r[0]), clean(r[1]), clean(r[2]), clean(r[3]), clean(r[4]),
        `${statusDot(clean(r[6]) || clean(r[5]))}${clean(r[6]) || clean(r[5])}`,
        clean(r[7])
      ]);
  }

  const empty = rows.length === 0;
  expandEl.innerHTML = `
    <div class="expand-header">
      <h3 style="color:${color}">📋 ${title} <span style="font-size:11px;color:var(--slate);font-weight:400">(${rows.length} data)</span></h3>
      <button class="expand-close" onclick="closeExpand('${cardKey}')">✕</button>
    </div>
    <div class="expand-table-wrap">
      ${empty ? '<div class="empty-state">Tidak ada data untuk kategori ini.</div>' : `
      <table>
        <thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead>
        <tbody>
          ${rows.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}
        </tbody>
      </table>`}
    </div>
  `;
}

// ============================================================
//  RENDER EVOTY TRACKER
// ============================================================
function renderEvotyTracker(rows) {
  let headerIdx = rows.findIndex(r => r.some(c => /^status$/i.test(clean(c))));
  if (headerIdx < 0) headerIdx = rows.findIndex(r => r.some(c => /status/i.test(clean(c))));

  let colStatus = -1, colProgress = -1, colRemark = -1, colName = -1, colNo = -1;
  if (headerIdx >= 0) {
    rows[headerIdx].forEach((c, i) => {
      const v = clean(c).toLowerCase();
      if (v === 'status') colStatus = i;
      if (/progress\s*\(%\)/.test(v) || v === 'progress (%)') colProgress = i;
      if (v === 'remark') colRemark = i;
      if (/uraian|pekerjaan/.test(v)) colName = i;
      if (v === 'no') colNo = i;
    });
  }

  const items = [];
  const dataRows = headerIdx >= 0 ? rows.slice(headerIdx + 1) : rows;

  for (let r of dataRows) {
    let status = '';
    if (colStatus >= 0) {
      status = clean(r[colStatus]);
    } else {
      for (let i = r.length - 1; i >= 0; i--) {
        if (/^(finish|on progress|not start)$/i.test(clean(r[i]))) {
          status = clean(r[i]);
          if (colStatus < 0) colStatus = i;
          break;
        }
      }
    }
    if (!status) continue;

    let name = colName >= 0 ? clean(r[colName]) : (clean(r[2]) || clean(r[1]));
    if (!name || name.length < 2) continue;
    const noVal = colNo >= 0 ? clean(r[colNo]) : clean(r[1]);
    if (isNaN(parseInt(noVal)) && colNo >= 0) continue;

    let pct = 0;
    if (colProgress >= 0) {
      pct = parseInt(clean(r[colProgress])) || 0;
    } else {
      for (let i = r.length - 1; i >= 0; i--) {
        const v = clean(r[i]);
        if (/^\d{1,3}%$/.test(v)) { pct = parseInt(v); break; }
      }
    }

    let remark = colRemark >= 0 ? clean(r[colRemark]) : (clean(r[r.length - 1]) || clean(r[r.length - 2]));
    items.push({ name, status, pct, remark });
  }

  window._data.evotyItems = items;

  const finish   = items.filter(i => /finish/i.test(i.status)).length;
  const progress = items.filter(i => /on progress/i.test(i.status)).length;
  const notstart = items.filter(i => /not start/i.test(i.status)).length;

  document.getElementById('e-total').textContent    = items.length;
  document.getElementById('e-finish').textContent   = finish;
  document.getElementById('e-progress').textContent = progress;
  document.getElementById('e-notstart').textContent = notstart;
  document.getElementById('cm-total-evoty').textContent    = items.length;
  document.getElementById('cm-evoty-finish').textContent   = finish;
  document.getElementById('cm-evoty-progress').textContent = progress;
  document.getElementById('cm-evoty-notstart').textContent = notstart;

  const list = document.getElementById('evoty-progress-list');
  if (!items.length) {
    list.innerHTML = '<div class="empty-state">Tidak ada data ditemukan. Pastikan GID sheet sudah benar.</div>';
    return items;
  }
  list.innerHTML = items.map(item => {
    const bc = badgeClass(item.status);
    return `
    <div class="progress-item">
      <div class="progress-header">
        <span class="progress-name">${item.name}</span>
        <div class="progress-meta">
          <span class="progress-pct" style="color:${bc==='finish'?'var(--green)':bc==='progress'?'var(--amber)':'var(--slate)'}">${item.pct}%</span>
          <span class="badge ${bc}">${item.status}</span>
        </div>
      </div>
      <div class="progress-bar-bg">
        <div class="progress-bar-fill ${bc}" style="width:${item.pct}%"></div>
      </div>
      ${item.remark ? `<div class="progress-remark">📝 ${item.remark}</div>` : ''}
    </div>`;
  }).join('');
  return items;
}

// ============================================================
//  RENDER EVOTY DAILY REPORT
// ============================================================
function renderEvotyDaily(rows) {
  const tbody = document.getElementById('evoty-daily-tbody');
  let headerIdx = rows.findIndex(r => r.some(c => /lokasi|pekerjaan|teknisi/i.test(clean(c))));
  const data = headerIdx >= 0 ? rows.slice(headerIdx + 1) : rows.slice(1);
  const filtered = data.filter(r => r.some(c => clean(c).length > 1));
  if (!filtered.length) { tbody.innerHTML = '<tr class="loading-row"><td colspan="6">Tidak ada data di sheet Daily Report.</td></tr>'; return; }
  tbody.innerHTML = filtered.map(r => `
    <tr>
      <td>${clean(r[2])}</td>
      <td>${clean(r[1])}</td>
      <td>${clean(r[5])}</td>
      <td>${clean(r[6])}</td>
      <td>${clean(r[8])}</td>
      <td>${clean(r[11])}</td>
    </tr>`).join('');
}

// ============================================================
//  RENDER HAUS TRACKER
// ============================================================
function renderHaus(rows) {
  let headerIdx = rows.findIndex(r => r.some(c => /ticket|store|issue/i.test(clean(c))));
  const data = headerIdx >= 0 ? rows.slice(headerIdx + 1) : rows.slice(1);
  const filtered = data.filter(r => clean(r[0]).length > 0 || clean(r[1]).length > 0);

  window._data.hausFiltered = filtered;

  const total        = filtered.length;
  const solved       = filtered.filter(r => /solved|selesai|close/i.test(r.join(' '))).length;
  const notCompleted = filtered.filter(r => /not completed/i.test(r.join(' '))).length;
  const pending      = filtered.filter(r => /pending/i.test(r.join(' '))).length;

  document.getElementById('h-total').textContent   = total;
  document.getElementById('h-solved').textContent  = solved;
  document.getElementById('h-open').textContent    = notCompleted;
  document.getElementById('h-pending').textContent = pending;
  document.getElementById('cm-total-haus').textContent  = total;
  document.getElementById('cm-haus-solved').textContent = solved;
  document.getElementById('cm-haus-open').textContent   = notCompleted;

  const tbody = document.getElementById('haus-tbody');
  if (!filtered.length) { tbody.innerHTML = '<tr class="loading-row"><td colspan="7">Tidak ada data ditemukan.</td></tr>'; return filtered; }
  tbody.innerHTML = filtered.map(r => {
    const status = clean(r[6]) || clean(r[5]) || '';
    return `<tr>
      <td style="font-family:'JetBrains Mono',monospace;font-size:11px">${clean(r[0])}</td>
      <td class="source-haus">${clean(r[1])}</td>
      <td>${clean(r[2])}</td>
      <td style="max-width:200px">${clean(r[3])}</td>
      <td>${clean(r[4])}</td>
      <td>${statusDot(status)}${status}</td>
      <td style="font-size:11px;color:var(--slate)">${clean(r[7])}</td>
    </tr>`;
  }).join('');
  return filtered;
}

// ============================================================
//  RENDER EVOTY ISSUE LOG
// ============================================================
function renderEvotyIssueLog(rows) {
  let headerIdx = rows.findIndex(r => r.some(c => /issue|kendala|area/i.test(clean(c))));
  const data = headerIdx >= 0 ? rows.slice(headerIdx + 1) : rows.slice(1);
  window._evotyIssueLog = data.filter(r => r.some(c => clean(c).length > 1));
  window._evotyIssueLogHeader = headerIdx >= 0 ? rows[headerIdx] : [];
}

// ============================================================
//  RENDER COMBINED TABLE
// ============================================================
function renderCombined(evotyItems, evotyIssueRows, hausRows) {
  const tbody = document.getElementById('combined-tbody');
  let html = '';

  for (const item of evotyItems) {
    html += `<tr>
      <td class="source-evoty">⚡ EVOTY</td>
      <td>${item.name}</td>
      <td>Tracker Project</td>
      <td>${item.remark || '—'}</td>
      <td>${statusDot(item.status)}${item.status}</td>
    </tr>`;
  }

  const issueData = window._evotyIssueLog || [];
  for (const r of issueData) {
    const status = r.find(c => /finish|close|open|pending|progress/i.test(clean(c)));
    const statusVal = status ? clean(status) : '';
    html += `<tr>
      <td class="source-evoty">⚡ EVOTY Issue</td>
      <td>${clean(r[1]) || clean(r[0])}</td>
      <td>${clean(r[2]) || '—'}</td>
      <td>${clean(r[3]) || '—'}</td>
      <td>${statusDot(statusVal)}${statusVal || '—'}</td>
    </tr>`;
  }

  let headerIdx = hausRows.findIndex(r => r.some(c => /ticket|store|issue/i.test(clean(c))));
  const hausData = headerIdx >= 0 ? hausRows.slice(headerIdx + 1) : hausRows.slice(1);
  for (const r of hausData.filter(r => r.some(c => clean(c).length > 1))) {
    const status = clean(r[6]) || clean(r[5]) || '';
    html += `<tr>
      <td class="source-haus">🏪 HAUS!</td>
      <td>${clean(r[1])}</td>
      <td>${clean(r[2])}: ${clean(r[3])}</td>
      <td>${clean(r[5]) || '—'}</td>
      <td>${statusDot(status)}${status}</td>
    </tr>`;
  }

  tbody.innerHTML = html || '<tr class="loading-row"><td colspan="5">Tidak ada data.</td></tr>';
}

// ============================================================
//  FILTER TABLE (SEARCH)
// ============================================================
function filterTable(tableId, query) {
  const q = query.toLowerCase();
  document.querySelectorAll(`#${tableId} tbody tr`).forEach(tr => {
    tr.style.display = tr.textContent.toLowerCase().includes(q) ? '' : 'none';
  });
}

// ============================================================
//  SWITCH TAB
// ============================================================
function switchTab(name) {
  document.querySelectorAll('.tab').forEach((t, i) => {
    t.classList.toggle('active', ['combined','evoty','haus'][i] === name);
  });
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  document.getElementById(`panel-${name}`).classList.add('active');
}

// ============================================================
//  MAIN SYNC
// ============================================================
async function syncAll() {
  const btn = document.getElementById('btn-sync');
  btn.classList.add('loading');
  btn.textContent = '⏳ Memuat...';

  try {
    const [evotyTracker, evotyDaily, evotyIssueLog, hausTracker] = await Promise.all([
      fetchSheet(EVOTY_ID, GID_EVOTY_TRACKER),
      fetchSheet(EVOTY_ID, GID_EVOTY_DAILY),
      fetchSheet(EVOTY_ID, GID_EVOTY_ISSUELOG),
      fetchSheet(HAUS_ID,  GID_HAUS_TRACKER),
    ]);

    const evotyItems = renderEvotyTracker(evotyTracker);
    renderEvotyDaily(evotyDaily);
    renderEvotyIssueLog(evotyIssueLog);
    renderHaus(hausTracker);
    renderCombined(evotyItems, evotyIssueLog, hausTracker);

    const now = new Date().toLocaleTimeString('id-ID', { hour:'2-digit', minute:'2-digit', second:'2-digit' });
    document.getElementById('last-sync').textContent = `Sync: ${now}`;
    showToast('Data berhasil disinkronkan!', 'success');
  } catch (err) {
    console.error(err);
    showToast('Gagal sync. Pastikan spreadsheet sudah di-share publik.', 'error');
  } finally {
    btn.classList.remove('loading');
    btn.innerHTML = '🔄 Sync Data';
  }
}

window.addEventListener('load', syncAll);
