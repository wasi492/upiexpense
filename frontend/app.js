/* =====================================================
   UPI Expense Tracker — Dashboard JavaScript
   ===================================================== */

// ── Config ──────────────────────────────────────────
let CONFIG = {
  apiUrl: localStorage.getItem('apiUrl') || (window.location.protocol === 'file:' ? 'http://localhost:3000' : ''),
  apiKey: localStorage.getItem('apiKey') || 'upi-tracker-secret-key-2024',
};

// ── State ────────────────────────────────────────────
let allTransactions = [];
let charts = {};
const REFRESH_INTERVAL = 30000; // 30 seconds

// ── Category icons ───────────────────────────────────
const CAT_ICONS = {
  'Food': '🍔', 'Transport': '🚗', 'Shopping': '🛍️',
  'Bills': '💡', 'Entertainment': '🎬', 'Healthcare': '🏥',
  'Transfer': '💸', 'Other': '📦'
};

const CAT_COLORS = [
  '#6387ff', '#00d4aa', '#ff5a7e', '#ffb347',
  '#a78bfa', '#38bdf8', '#fb923c', '#4ade80'
];

// ── API Helper ───────────────────────────────────────
async function api(endpoint, options = {}) {
  const res = await fetch(`${CONFIG.apiUrl}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': CONFIG.apiKey,
      ...options.headers
    }
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

// ── Format helpers ───────────────────────────────────
function formatINR(amount) {
  return '₹' + Math.abs(amount).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function formatDate(ts) {
  const d = new Date(ts);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    + ' ' + d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

function formatMonth(ym) {
  const [y, m] = ym.split('-');
  return new Date(y, m - 1).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
}

// ── Toast ────────────────────────────────────────────
function showToast(msg, type = '') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = `toast show ${type}`;
  setTimeout(() => t.className = 'toast', 3000);
}

// ── Connection Status ────────────────────────────────
function setStatus(state, msg) {
  const dot = document.querySelector('.status-dot');
  const label = document.querySelector('.connection-status span');
  dot.className = 'status-dot ' + state;
  label.textContent = msg;
}

// ── Navigation ───────────────────────────────────────
function navigateTo(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('page-' + page).classList.add('active');
  document.getElementById('nav-' + page).classList.add('active');
  document.getElementById('pageTitle').textContent = {
    dashboard: 'Dashboard',
    transactions: 'Transactions',
    analytics: 'Analytics',
    settings: 'API Settings'
  }[page];

  if (page === 'analytics') loadAnalyticsCharts();
  if (page === 'transactions') renderTransactionTable(allTransactions);
  if (page === 'settings') loadSettings();

  // Close sidebar on mobile
  if (window.innerWidth <= 768) {
    document.getElementById('sidebar').classList.remove('open');
  }
}

document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', (e) => {
    e.preventDefault();
    navigateTo(item.dataset.page);
  });
});

function toggleSidebar() {
  const sb = document.getElementById('sidebar');
  sb.classList.toggle('open');
  sb.classList.toggle('hidden');
  document.getElementById('main').classList.toggle('expanded');
}

// ── Chart defaults ────────────────────────────────────
Chart.defaults.color = '#8899cc';
Chart.defaults.borderColor = 'rgba(99, 135, 255, 0.08)';
Chart.defaults.font.family = 'Inter, system-ui, sans-serif';

function destroyChart(id) {
  if (charts[id]) { charts[id].destroy(); delete charts[id]; }
}

// ── Load Summary Cards ────────────────────────────────
async function loadSummary() {
  try {
    const data = await api('/api/analytics/summary');
    document.getElementById('totalSpent').textContent = formatINR(data.totalSpent);
    document.getElementById('totalReceived').textContent = formatINR(data.totalReceived);
    document.getElementById('txnCount').textContent = data.transactionCount.toLocaleString('en-IN');
    document.getElementById('avgTxn').textContent = `Avg per txn: ${formatINR(data.avgTransactionAmount)}`;

    const net = data.netBalance;
    document.getElementById('netBalance').textContent = (net >= 0 ? '+' : '') + formatINR(net);
    document.getElementById('netBalance').style.color = net >= 0 ? '#00d4aa' : '#ff5a7e';
    document.getElementById('balanceStatus').textContent = net >= 0 ? '✅ You are in surplus' : '⚠️ You are spending more';
  } catch (e) {
    console.error('Summary error:', e);
  }
}

// ── Trend Chart (last 30 days) ────────────────────────
async function loadTrendChart() {
  try {
    const data = await api('/api/analytics/by-day');
    destroyChart('trend');

    const labels = data.map(d => {
      const dt = new Date(d.day);
      return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
    });

    charts.trend = new Chart(document.getElementById('trendChart'), {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Spent',
            data: data.map(d => d.debit),
            borderColor: '#ff5a7e',
            backgroundColor: 'rgba(255,90,126,0.08)',
            fill: true,
            tension: 0.4,
            pointRadius: 3,
            pointHoverRadius: 6,
          },
          {
            label: 'Received',
            data: data.map(d => d.credit),
            borderColor: '#00d4aa',
            backgroundColor: 'rgba(0,212,170,0.08)',
            fill: true,
            tension: 0.4,
            pointRadius: 3,
            pointHoverRadius: 6,
          }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { color: 'rgba(99,135,255,0.06)' }, ticks: { maxRotation: 45 } },
          y: {
            grid: { color: 'rgba(99,135,255,0.06)' },
            ticks: { callback: v => '₹' + v.toLocaleString('en-IN') }
          }
        }
      }
    });
  } catch (e) { console.error('Trend chart error:', e); }
}

// ── Category Donut Chart ──────────────────────────────
async function loadCategoryChart() {
  try {
    const data = await api('/api/analytics/by-category');
    const debits = data.filter(d => d.debit > 0).sort((a, b) => b.debit - a.debit);
    destroyChart('category');

    const labels = debits.map(d => (CAT_ICONS[d.category] || '📦') + ' ' + d.category);
    const values = debits.map(d => d.debit);
    const colors = debits.map((_, i) => CAT_COLORS[i % CAT_COLORS.length]);

    charts.category = new Chart(document.getElementById('categoryChart'), {
      type: 'doughnut',
      data: { labels, datasets: [{ data: values, backgroundColor: colors, borderWidth: 2, borderColor: '#1a2340', hoverOffset: 6 }] },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: c => ` ${formatINR(c.parsed)}` } }
        },
        cutout: '68%'
      }
    });

    // Custom legend
    const legend = document.getElementById('categoryLegend');
    legend.innerHTML = debits.map((d, i) => `
      <div class="legend-item">
        <span class="legend-name">
          <span class="legend-color" style="background:${colors[i]}"></span>
          ${CAT_ICONS[d.category] || '📦'} ${d.category}
        </span>
        <span class="legend-amount">${formatINR(d.debit)}</span>
      </div>
    `).join('');
  } catch (e) { console.error('Category chart error:', e); }
}

// ── Monthly Chart ─────────────────────────────────────
async function loadMonthChart(canvasId = 'monthChart') {
  try {
    const data = await api('/api/analytics/by-month');
    destroyChart(canvasId);

    const labels = data.map(d => formatMonth(d.month));
    charts[canvasId] = new Chart(document.getElementById(canvasId), {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Spent',
            data: data.map(d => d.debit),
            backgroundColor: 'rgba(255,90,126,0.75)',
            borderRadius: 6
          },
          {
            label: 'Received',
            data: data.map(d => d.credit),
            backgroundColor: 'rgba(0,212,170,0.75)',
            borderRadius: 6
          }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { position: 'top' } },
        scales: {
          x: { grid: { display: false } },
          y: { grid: { color: 'rgba(99,135,255,0.06)' }, ticks: { callback: v => '₹' + v.toLocaleString('en-IN') } }
        }
      }
    });
  } catch (e) { console.error('Month chart error:', e); }
}

// ── Merchant Chart ────────────────────────────────────
async function loadMerchantChart(canvasId = 'merchantChart', horizontal = false) {
  try {
    const data = await api('/api/analytics/top-merchants');
    destroyChart(canvasId);

    const colors = data.map((_, i) => CAT_COLORS[i % CAT_COLORS.length]);

    charts[canvasId] = new Chart(document.getElementById(canvasId), {
      type: 'bar',
      data: {
        labels: data.map(d => d.merchant),
        datasets: [{
          label: 'Total Spent',
          data: data.map(d => d.total),
          backgroundColor: colors,
          borderRadius: 6
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { color: 'rgba(99,135,255,0.06)' }, ticks: { callback: v => '₹' + v.toLocaleString('en-IN') } },
          y: { grid: { display: false } }
        }
      }
    });
  } catch (e) { console.error('Merchant chart error:', e); }
}

// ── Category Bar Chart (Analytics page) ──────────────
async function loadCategoryBarChart() {
  try {
    const data = await api('/api/analytics/by-category');
    const debits = data.filter(d => d.debit > 0).sort((a, b) => b.debit - a.debit);
    destroyChart('categoryBar');

    charts.categoryBar = new Chart(document.getElementById('categoryBarChart'), {
      type: 'bar',
      data: {
        labels: debits.map(d => (CAT_ICONS[d.category] || '📦') + ' ' + d.category),
        datasets: [{
          label: 'Amount Spent (₹)',
          data: debits.map(d => d.debit),
          backgroundColor: debits.map((_, i) => CAT_COLORS[i % CAT_COLORS.length]),
          borderRadius: 6
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false } },
          y: { grid: { color: 'rgba(99,135,255,0.06)' }, ticks: { callback: v => '₹' + v.toLocaleString('en-IN') } }
        }
      }
    });
  } catch (e) { console.error('Category bar error:', e); }
}

// ── Load Transactions ─────────────────────────────────
async function loadTransactions() {
  try {
    const data = await api('/api/transactions?limit=500');
    allTransactions = data.transactions;
    renderTransactionTable(allTransactions);
  } catch (e) { console.error('Transactions error:', e); }
}

function renderTransactionTable(txns) {
  const tbody = document.getElementById('txnTableBody');
  if (!txns || txns.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="loading-row">No transactions found. Run <code>node seed.js</code> to add demo data.</td></tr>';
    document.getElementById('txnCountBar').textContent = 'Showing 0 transactions';
    return;
  }

  tbody.innerHTML = txns.map(t => `
    <tr>
      <td style="color:#8899cc;white-space:nowrap">${formatDate(t.timestamp)}</td>
      <td>
        <div style="font-weight:600">${t.merchant || '—'}</div>
        ${t.upi_id ? `<div style="font-size:11px;color:#4d5f8a">${t.upi_id}</div>` : ''}
      </td>
      <td style="color:#8899cc">${t.bank || '—'}</td>
      <td><span class="cat-badge">${CAT_ICONS[t.category] || '📦'} ${t.category}</span></td>
      <td><span class="type-badge ${t.type}">${t.type === 'debit' ? '↑' : '↓'} ${t.type}</span></td>
      <td class="amount-${t.type}">${t.type === 'debit' ? '-' : '+'}${formatINR(t.amount)}</td>
      <td>
        <button class="del-btn" onclick="deleteTransaction('${t.id}')">🗑 Delete</button>
      </td>
    </tr>
  `).join('');

  document.getElementById('txnCountBar').textContent = `Showing ${txns.length} transaction${txns.length !== 1 ? 's' : ''}`;
}

function filterTransactions() {
  const search = document.getElementById('searchInput').value.toLowerCase();
  const typeF = document.getElementById('typeFilter').value;
  const catF = document.getElementById('categoryFilter').value;

  const filtered = allTransactions.filter(t => {
    const matchSearch = !search ||
      (t.merchant || '').toLowerCase().includes(search) ||
      (t.upi_id || '').toLowerCase().includes(search) ||
      (t.bank || '').toLowerCase().includes(search);
    const matchType = !typeF || t.type === typeF;
    const matchCat = !catF || t.category === catF;
    return matchSearch && matchType && matchCat;
  });

  renderTransactionTable(filtered);
}

async function deleteTransaction(id) {
  if (!confirm('Delete this transaction?')) return;
  try {
    await api(`/api/transactions/${id}`, { method: 'DELETE' });
    showToast('Transaction deleted', 'success');
    await refreshAll();
  } catch (e) {
    showToast('Failed to delete', 'error');
  }
}

// ── Analytics Page Charts ─────────────────────────────
function loadAnalyticsCharts() {
  loadMonthChart('fullMonthChart');
  loadCategoryBarChart();
  loadMerchantChart('merchantBarChart');
}

// ── Settings ──────────────────────────────────────────
function loadSettings() {
  document.getElementById('apiUrlInput').value = CONFIG.apiUrl;
  document.getElementById('apiKeyInput').value = CONFIG.apiKey;
  document.getElementById('codeBaseUrl').textContent = CONFIG.apiUrl.replace('localhost', 'YOUR_PC_IP');
  document.getElementById('codeApiKey').textContent = CONFIG.apiKey;
}

function toggleKeyVisibility() {
  const input = document.getElementById('apiKeyInput');
  const btn = document.querySelector('.show-key-btn');
  if (input.type === 'password') {
    input.type = 'text';
    btn.textContent = '🙈 Hide';
  } else {
    input.type = 'password';
    btn.textContent = '👁 Show';
  }
}

async function saveSettings() {
  const url = document.getElementById('apiUrlInput').value.trim().replace(/\/$/, '');
  const key = document.getElementById('apiKeyInput').value.trim();
  const resultEl = document.getElementById('testResult');

  CONFIG.apiUrl = url;
  CONFIG.apiKey = key;
  localStorage.setItem('apiUrl', url);
  localStorage.setItem('apiKey', key);

  resultEl.className = 'test-result';
  resultEl.textContent = 'Testing connection...';
  resultEl.style.display = 'block';

  try {
    const res = await fetch(`${url}/api/health`);
    if (res.ok) {
      resultEl.className = 'test-result success';
      resultEl.textContent = '✅ Connected! Backend is running.';
      showToast('Settings saved & connected!', 'success');
      refreshAll();
    } else {
      throw new Error('Bad response');
    }
  } catch (e) {
    resultEl.className = 'test-result error';
    resultEl.textContent = '❌ Cannot connect. Make sure backend is running: node index.js';
  }
}

// ── Main Refresh ──────────────────────────────────────
async function refreshAll() {
  const btn = document.getElementById('refreshBtn');
  btn.classList.add('spinning');
  setStatus('connecting', 'Syncing...');

  try {
    await Promise.all([
      loadSummary(),
      loadTrendChart(),
      loadCategoryChart(),
      loadMonthChart(),
      loadMerchantChart(),
      loadTransactions(),
    ]);

    setStatus('connected', 'Connected');
    const now = new Date().toLocaleTimeString('en-IN');
    document.getElementById('lastRefresh').textContent = 'Last refresh: ' + now;
    showToast('Dashboard refreshed', 'success');
  } catch (e) {
    setStatus('disconnected', 'Disconnected');
    showToast('Cannot reach backend. Is it running?', 'error');
    console.error('Refresh error:', e);
  } finally {
    btn.classList.remove('spinning');
  }
}

// ── Auto-refresh ──────────────────────────────────────
setInterval(refreshAll, REFRESH_INTERVAL);

// ── Init ──────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  refreshAll();
});
