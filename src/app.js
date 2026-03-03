// ===== Constants =====
const STORAGE_KEY = 'tsuruhashi-cho-logs';
const SETTINGS_KEY = 'tsuruhashi-cho-settings';

// ===== Elements =====
const screens = document.querySelectorAll('.screen');
const tabBtns = document.querySelectorAll('.tab-btn');

// Input screen
const inputUrl = document.getElementById('inputUrl');
const inputSource = document.getElementById('inputSource');
const inputCore = document.getElementById('inputCore');
const coreCount = document.getElementById('coreCount');
const inputDiff = document.getElementById('inputDiff');
const inputUsage = document.getElementById('inputUsage');
const roiUnderstanding = document.getElementById('roiUnderstanding');
const roiTransferability = document.getElementById('roiTransferability');
const btnSaveAndCopy = document.getElementById('btnSaveAndCopy');
const btnCopyOnly = document.getElementById('btnCopyOnly');

// Log screen
const logCount = document.getElementById('logCount');
const menuBtn = document.getElementById('menuBtn');
const dropdownMenu = document.getElementById('dropdownMenu');
const menuExport = document.getElementById('menuExport');
const menuImport = document.getElementById('menuImport');
const menuDeleteAll = document.getElementById('menuDeleteAll');
const importFileInput = document.getElementById('importFileInput');
const filterBar = document.querySelector('.filter-bar');
const logList = document.getElementById('logList');

// Report screen
const prevMonth = document.getElementById('prevMonth');
const nextMonth = document.getElementById('nextMonth');
const monthLabel = document.getElementById('monthLabel');
const reportStats = document.getElementById('reportStats');
const gapAnalysis = document.getElementById('gapAnalysis');
const highTransferList = document.getElementById('highTransferList');
const investmentInput = document.getElementById('investmentInput');
const costAnalysis = document.getElementById('costAnalysis');
const btnReportCopy = document.getElementById('btnReportCopy');
const btnReportDownload = document.getElementById('btnReportDownload');

// Shared
const toast = document.getElementById('toast');
const dialogOverlay = document.getElementById('dialogOverlay');
const dialogMessage = document.getElementById('dialogMessage');
const dialogCancel = document.getElementById('dialogCancel');
const dialogConfirm = document.getElementById('dialogConfirm');

// ===== State =====
let currentFilter = 'all';
let reportDate = new Date();
let understanding = 0;
let transferability = 0;

// ===== Data helpers =====
function loadLogs() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveLogs(logs) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
}

// ===== Tab navigation =====
tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.screen;
    screens.forEach(s => s.classList.remove('active'));
    tabBtns.forEach(b => b.classList.remove('active'));
    document.getElementById(target).classList.add('active');
    btn.classList.add('active');

    if (target === 'screenLogs') renderLogList();
    if (target === 'screenReport') renderReport();
  });
});

// ===== Toast =====
let toastTimer;
function showToast(message, success = false) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.toggle('success', success);
  toast.classList.add('show');
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2000);
}

// ===== Dialog =====
let dialogResolver;
function showDialog(message) {
  return new Promise(resolve => {
    dialogResolver = resolve;
    dialogMessage.textContent = message;
    dialogOverlay.classList.add('show');
  });
}

dialogCancel.addEventListener('click', () => {
  dialogOverlay.classList.remove('show');
  if (dialogResolver) dialogResolver(false);
});

dialogConfirm.addEventListener('click', () => {
  dialogOverlay.classList.remove('show');
  if (dialogResolver) dialogResolver(true);
});

// ===== Clipboard =====
async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      return true;
    } catch {
      return false;
    } finally {
      document.body.removeChild(textarea);
    }
  }
}

// ===== Stars =====
function renderStars(n) {
  return '\u2605'.repeat(n) + '\u2606'.repeat(5 - n);
}

// ===== Core character count =====
inputCore.addEventListener('input', () => {
  const len = [...inputCore.value].length;
  coreCount.textContent = `${len}/40`;
  if (len > 40) {
    inputCore.value = [...inputCore.value].slice(0, 40).join('');
    coreCount.textContent = '40/40';
  }
  inputCore.classList.remove('error');
});

// Remove error on input
inputUrl.addEventListener('input', () => inputUrl.classList.remove('error'));
inputUsage.addEventListener('input', () => inputUsage.classList.remove('error'));

// ===== ROI selection =====
roiUnderstanding.addEventListener('click', (e) => {
  const btn = e.target.closest('.roi-btn');
  if (!btn) return;
  roiUnderstanding.querySelectorAll('.roi-btn').forEach(b => b.classList.remove('selected'));
  btn.classList.add('selected');
  understanding = parseInt(btn.dataset.value);
});

roiTransferability.addEventListener('click', (e) => {
  const btn = e.target.closest('.roi-btn');
  if (!btn) return;
  roiTransferability.querySelectorAll('.roi-btn').forEach(b => b.classList.remove('selected'));
  btn.classList.add('selected');
  transferability = parseInt(btn.dataset.value);
});

// ===== Markdown generation (single log) =====
function logToMarkdown(log) {
  const date = new Date(log.createdAt);
  const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

  let md = `## 研究ログ: ${log.core}\n\n`;
  md += `- **日付**: ${dateStr}\n`;
  md += `- **URL**: ${log.url}\n`;
  if (log.source) md += `- **ソース**: ${log.source}\n`;
  md += `- **売り物の核**: ${log.core}\n`;
  if (log.diff) md += `- **無料との差分**: ${log.diff.replace(/\n/g, ' / ')}\n`;
  if (log.usage) md += `- **自分ならどう使う？**: ${log.usage.replace(/\n/g, ' / ')}\n`;
  md += `- **理解度**: ${log.roi.understanding}/5\n`;
  md += `- **転用可能性**: ${log.roi.transferability}/5\n`;

  return md;
}

// ===== Validation =====
function validateInput() {
  if (!inputUrl.value.trim()) {
    showToast('URLを入力して');
    inputUrl.classList.add('error');
    inputUrl.focus();
    return false;
  }
  if (!inputCore.value.trim()) {
    showToast('売り物の核を入力して');
    inputCore.classList.add('error');
    inputCore.focus();
    return false;
  }
  if (!inputUsage.value.trim()) {
    showToast('使い方を入力して');
    inputUsage.classList.add('error');
    inputUsage.focus();
    return false;
  }
  if (!understanding) {
    showToast('理解度を選んで');
    return false;
  }
  if (!transferability) {
    showToast('転用可能性を選んで');
    return false;
  }
  return true;
}

// ===== Create log from input =====
function createLogFromInput() {
  return {
    id: 'log_' + Date.now(),
    createdAt: new Date().toISOString(),
    url: inputUrl.value.trim(),
    source: inputSource.value.trim(),
    core: inputCore.value.trim(),
    diff: inputDiff.value.trim(),
    usage: inputUsage.value.trim(),
    roi: {
      understanding: understanding,
      transferability: transferability
    }
  };
}

// ===== Clear input =====
function clearInput() {
  inputUrl.value = '';
  inputSource.value = '';
  inputCore.value = '';
  inputDiff.value = '';
  inputUsage.value = '';
  coreCount.textContent = '0/40';
  understanding = 0;
  transferability = 0;
  roiUnderstanding.querySelectorAll('.roi-btn').forEach(b => b.classList.remove('selected'));
  roiTransferability.querySelectorAll('.roi-btn').forEach(b => b.classList.remove('selected'));
}

// ===== Save and Copy =====
btnSaveAndCopy.addEventListener('click', async () => {
  if (!validateInput()) return;

  const log = createLogFromInput();
  const logs = loadLogs();
  logs.unshift(log);
  saveLogs(logs);

  const md = logToMarkdown(log);
  const ok = await copyToClipboard(md);

  clearInput();

  if (ok) {
    btnSaveAndCopy.textContent = '保存+コピー完了';
    btnSaveAndCopy.classList.add('success');
    showToast('保存しました', true);
    setTimeout(() => {
      btnSaveAndCopy.textContent = '保存してコピー';
      btnSaveAndCopy.classList.remove('success');
    }, 2000);
  } else {
    showToast('保存しました（コピー失敗）');
  }
});

// ===== Copy Only =====
btnCopyOnly.addEventListener('click', async () => {
  if (!validateInput()) return;

  const log = createLogFromInput();
  const md = logToMarkdown(log);
  const ok = await copyToClipboard(md);

  clearInput();

  if (ok) {
    showToast('コピーしました', true);
  } else {
    showToast('コピー失敗');
  }
});

// ===== Log list =====
function getFilteredLogs() {
  const logs = loadLogs();
  if (currentFilter === 'all') return logs;

  const now = new Date();
  let targetYear, targetMonth;

  if (currentFilter === 'this-month') {
    targetYear = now.getFullYear();
    targetMonth = now.getMonth();
  } else {
    const d = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    targetYear = d.getFullYear();
    targetMonth = d.getMonth();
  }

  return logs.filter(log => {
    const d = new Date(log.createdAt);
    return d.getFullYear() === targetYear && d.getMonth() === targetMonth;
  });
}

function renderLogList() {
  const logs = getFilteredLogs();
  logCount.textContent = `(${logs.length}件)`;

  if (logs.length === 0) {
    logList.innerHTML = '<div class="log-empty">ログがありません</div>';
    return;
  }

  logList.innerHTML = logs.map(log => {
    const date = new Date(log.createdAt);
    const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

    return `
      <div class="log-card" data-id="${log.id}">
        <div class="log-card-header">
          <span class="log-card-date">${dateStr}</span>
          ${log.source ? `<span class="log-card-source">${escapeHtml(log.source)}</span>` : ''}
        </div>
        <div class="log-card-core">${escapeHtml(log.core)}</div>
        <div class="log-card-roi">
          <span>理解度: <span class="stars">${renderStars(log.roi.understanding)}</span></span>
          <span>転用: <span class="stars">${renderStars(log.roi.transferability)}</span></span>
        </div>
        <div class="log-card-details">
          ${log.url ? `<div class="log-detail-label">URL</div><div class="log-detail-text">${escapeHtml(log.url)}</div>` : ''}
          ${log.diff ? `<div class="log-detail-label">無料との差分</div><div class="log-detail-text">${escapeHtml(log.diff)}</div>` : ''}
          ${log.usage ? `<div class="log-detail-label">自分ならどう使う？</div><div class="log-detail-text">${escapeHtml(log.usage)}</div>` : ''}
          <div class="log-card-actions">
            <button class="log-action-btn" data-action="copy" data-id="${log.id}">コピー</button>
            <button class="log-action-btn danger" data-action="delete" data-id="${log.id}">削除</button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// Log card events
logList.addEventListener('click', async (e) => {
  const actionBtn = e.target.closest('[data-action]');
  if (actionBtn) {
    e.stopPropagation();
    const id = actionBtn.dataset.id;
    const action = actionBtn.dataset.action;

    if (action === 'copy') {
      const logs = loadLogs();
      const log = logs.find(l => l.id === id);
      if (log) {
        const ok = await copyToClipboard(logToMarkdown(log));
        if (ok) showToast('コピーしました', true);
      }
      return;
    }

    if (action === 'delete') {
      const ok = await showDialog('このログを削除しますか？');
      if (ok) {
        const logs = loadLogs().filter(l => l.id !== id);
        saveLogs(logs);
        renderLogList();
        showToast('削除しました');
      }
      return;
    }
  }

  const card = e.target.closest('.log-card');
  if (card) {
    card.classList.toggle('expanded');
  }
});

// Filter
filterBar.addEventListener('click', (e) => {
  const btn = e.target.closest('.filter-btn');
  if (!btn) return;
  filterBar.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  currentFilter = btn.dataset.filter;
  renderLogList();
});

// ===== Menu =====
menuBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  dropdownMenu.classList.toggle('show');
});

document.addEventListener('click', () => {
  dropdownMenu.classList.remove('show');
});

// Export
menuExport.addEventListener('click', () => {
  const logs = loadLogs();
  const data = {
    version: 1,
    exportedAt: new Date().toISOString(),
    logs: logs
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStr = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `tsuruhashi-cho-export-${dateStr}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('エクスポートしました', true);
});

// Import
menuImport.addEventListener('click', () => {
  importFileInput.click();
});

importFileInput.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;

  try {
    const text = await file.text();
    const data = JSON.parse(text);

    if (!data.version || data.version !== 1) {
      showToast('バージョンが不正です');
      return;
    }

    if (!Array.isArray(data.logs)) {
      showToast('データ形式が不正です');
      return;
    }

    const existing = loadLogs();
    const ok = await showDialog(`${data.logs.length}件のログをインポートします（既存${existing.length}件に追加）`);
    if (!ok) return;

    // Merge by ID
    const merged = [...existing];
    for (const log of data.logs) {
      const idx = merged.findIndex(l => l.id === log.id);
      if (idx >= 0) {
        merged[idx] = log;
      } else {
        merged.push(log);
      }
    }

    // Sort by createdAt descending
    merged.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    saveLogs(merged);
    renderLogList();
    showToast(`${data.logs.length}件インポートしました`, true);
  } catch {
    showToast('JSONの読み込みに失敗しました');
  }

  importFileInput.value = '';
});

// Delete all
menuDeleteAll.addEventListener('click', async () => {
  const logs = loadLogs();
  if (logs.length === 0) {
    showToast('データがありません');
    return;
  }
  const ok = await showDialog(`全${logs.length}件のデータを削除しますか？\nこの操作は元に戻せません。`);
  if (ok) {
    localStorage.removeItem(STORAGE_KEY);
    renderLogList();
    showToast('全データを削除しました');
  }
});

// ===== Monthly report =====
function getMonthLogs(year, month) {
  return loadLogs().filter(log => {
    const d = new Date(log.createdAt);
    return d.getFullYear() === year && d.getMonth() === month;
  });
}

function renderReport() {
  const year = reportDate.getFullYear();
  const month = reportDate.getMonth();
  monthLabel.textContent = `${year}年${month + 1}月`;

  const logs = getMonthLogs(year, month);

  if (logs.length === 0) {
    reportStats.innerHTML = '<div class="report-empty">この月のデータはありません</div>';
    gapAnalysis.innerHTML = '';
    highTransferList.innerHTML = '';
    costAnalysis.innerHTML = '';
    return;
  }

  // Summary
  const avgUnderstanding = (logs.reduce((s, l) => s + l.roi.understanding, 0) / logs.length).toFixed(1);
  const avgTransferability = (logs.reduce((s, l) => s + l.roi.transferability, 0) / logs.length).toFixed(1);
  const highTransferCount = logs.filter(l => l.roi.transferability >= 4).length;
  const highTransferPct = Math.round(highTransferCount / logs.length * 100);

  reportStats.innerHTML = `
    <div class="report-stat-row"><span class="report-stat-label">読んだ記事</span><span class="report-stat-value">${logs.length}本</span></div>
    <div class="report-stat-row"><span class="report-stat-label">理解度 平均</span><span class="report-stat-value">${avgUnderstanding}</span></div>
    <div class="report-stat-row"><span class="report-stat-label">転用可能性 平均</span><span class="report-stat-value">${avgTransferability}</span></div>
    <div class="report-stat-row"><span class="report-stat-label">転用可能性4以上の割合</span><span class="report-stat-value">${highTransferPct}%</span></div>
  `;

  // Gap analysis (threshold: 4)
  const interestingOnly = logs.filter(l => l.roi.understanding >= 4 && l.roi.transferability <= 2).length;
  const practicalReread = logs.filter(l => l.roi.understanding <= 2 && l.roi.transferability >= 4).length;
  const immediate = logs.filter(l => l.roi.understanding >= 4 && l.roi.transferability >= 4).length;

  gapAnalysis.innerHTML = `
    <div class="gap-row"><span class="gap-label">理解度高×転用低（面白いだけ）</span><span class="gap-value">${interestingOnly}本</span></div>
    <div class="gap-row"><span class="gap-label">理解度低×転用高（要再読）</span><span class="gap-value">${practicalReread}本</span></div>
    <div class="gap-row"><span class="gap-label">両方高（即戦力）</span><span class="gap-value">${immediate}本</span></div>
  `;

  // High transferability list
  const highLogs = logs.filter(l => l.roi.transferability >= 4);
  if (highLogs.length === 0) {
    highTransferList.innerHTML = '<div class="report-empty">該当なし</div>';
  } else {
    highTransferList.innerHTML = highLogs.map(l =>
      `<div class="high-transfer-item">${escapeHtml(l.core)} <span class="high-transfer-score">(転用: ${l.roi.transferability})</span></div>`
    ).join('');
  }

  // Cost analysis
  updateCostAnalysis(logs.length);
}

function updateCostAnalysis(count) {
  const investment = parseInt(investmentInput.value) || 0;
  if (count === 0 || investment === 0) {
    costAnalysis.innerHTML = '';
    return;
  }
  const costPerArticle = Math.round(investment / count);
  costAnalysis.innerHTML = `
    <div class="report-stat-row"><span class="report-stat-label">1記事あたりのコスト</span><span class="report-stat-value">${costPerArticle}円</span></div>
  `;
}

investmentInput.addEventListener('input', () => {
  const year = reportDate.getFullYear();
  const month = reportDate.getMonth();
  const logs = getMonthLogs(year, month);
  updateCostAnalysis(logs.length);
});

// Month navigation
prevMonth.addEventListener('click', () => {
  reportDate.setMonth(reportDate.getMonth() - 1);
  renderReport();
});

nextMonth.addEventListener('click', () => {
  reportDate.setMonth(reportDate.getMonth() + 1);
  renderReport();
});

// ===== Monthly report Markdown =====
function generateReportMarkdown() {
  const year = reportDate.getFullYear();
  const month = reportDate.getMonth();
  const logs = getMonthLogs(year, month);

  if (logs.length === 0) return '';

  const avgU = (logs.reduce((s, l) => s + l.roi.understanding, 0) / logs.length).toFixed(1);
  const avgT = (logs.reduce((s, l) => s + l.roi.transferability, 0) / logs.length).toFixed(1);
  const highPct = Math.round(logs.filter(l => l.roi.transferability >= 4).length / logs.length * 100);
  const interestingOnly = logs.filter(l => l.roi.understanding >= 4 && l.roi.transferability <= 2).length;
  const practicalReread = logs.filter(l => l.roi.understanding <= 2 && l.roi.transferability >= 4).length;
  const immediate = logs.filter(l => l.roi.understanding >= 4 && l.roi.transferability >= 4).length;

  let md = `# つるはし帖 月次レポート: ${year}年${month + 1}月\n\n`;
  md += `## サマリー\n`;
  md += `- 読んだ記事: ${logs.length}本\n`;
  md += `- 理解度 平均: ${avgU}\n`;
  md += `- 転用可能性 平均: ${avgT}\n`;
  md += `- 転用可能性4以上の割合: ${highPct}%\n\n`;

  md += `## ギャップ分析\n`;
  md += `- 理解度高×転用低（面白いだけ）: ${interestingOnly}本\n`;
  md += `- 理解度低×転用高（実践向き・要再読）: ${practicalReread}本\n`;
  md += `- 両方高（即戦力）: ${immediate}本\n\n`;

  const highLogs = logs.filter(l => l.roi.transferability >= 4);
  if (highLogs.length > 0) {
    md += `## 転用可能性が高い記事（4以上）\n`;
    highLogs.forEach((l, i) => {
      md += `${i + 1}. ${l.core}（転用可能性: ${l.roi.transferability}）\n`;
      md += `   URL: ${l.url}\n`;
    });
    md += '\n';
  }

  md += `## 全ログ\n\n`;
  logs.forEach(log => {
    const d = new Date(log.createdAt);
    const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    md += `### ${ds}: ${log.core}\n`;
    md += `- URL: ${log.url}\n`;
    if (log.source) md += `- ソース: ${log.source}\n`;
    if (log.diff) md += `- 無料との差分: ${log.diff.replace(/\n/g, ' / ')}\n`;
    if (log.usage) md += `- 自分ならどう使う？: ${log.usage.replace(/\n/g, ' / ')}\n`;
    md += `- 理解度: ${log.roi.understanding}/5 | 転用可能性: ${log.roi.transferability}/5\n\n`;
  });

  return md;
}

// Report copy
btnReportCopy.addEventListener('click', async () => {
  const md = generateReportMarkdown();
  if (!md) {
    showToast('レポートデータがありません');
    return;
  }
  const ok = await copyToClipboard(md);
  if (ok) showToast('レポートをコピーしました', true);
});

// Report download
btnReportDownload.addEventListener('click', () => {
  const md = generateReportMarkdown();
  if (!md) {
    showToast('レポートデータがありません');
    return;
  }
  const year = reportDate.getFullYear();
  const month = String(reportDate.getMonth() + 1).padStart(2, '0');
  const blob = new Blob([md], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `tsuruhashi-cho-report-${year}-${month}.md`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('ダウンロードしました', true);
});

// ===== Service Worker =====
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
