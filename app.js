// Money is stored as integer cents to avoid floating-point rounding bugs.
let tx = [];
let budgets = {};

const $ = id => document.getElementById(id);
const KEY = 'pocket-ledger-v1';
const DEFAULT_CATS = ['Food', 'Rent', 'Transport', 'Bills', 'Shopping', 'Health', 'Entertainment', 'Education', 'Salary', 'Savings'];

// ---------- Storage ----------
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || '{}');
    tx = d.tx || [];
    budgets = d.budgets || {};
  } catch (e) {
    tx = [];
    budgets = {};
  }
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ tx, budgets }));
  } catch (e) {
    $('msg').textContent = 'Couldn’t save in this browser. Your data lasts until you close the page.';
  }
}

// ---------- Helpers ----------
const money = c => (c < 0 ? '-' : '') + '$' + (Math.abs(c) / 100).toFixed(2);
const today = () => new Date().toISOString().slice(0, 10);
const esc = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));

// ---------- Category dropdown ----------
// Default categories first, then any custom ones you've used, then "Other…".
function fillCats() {
  const sel = $('catsel');
  const cur = sel.value;
  const custom = [...new Set(tx.map(t => t.category))].filter(c => !DEFAULT_CATS.includes(c));
  sel.innerHTML = [...DEFAULT_CATS, ...custom].map(c => `<option>${esc(c)}</option>`).join('')
    + '<option value="__other">Other…</option>';
  if ([...sel.options].some(o => o.value === cur)) sel.value = cur;
}

$('catsel').onchange = () => {
  const other = $('catsel').value === '__other';
  $('cat').hidden = !other;
  if (other) $('cat').focus();
};

// ---------- Charts ----------
let pieChart, barChart;
const PALETTE = ['#2ee59d', '#3b9eff', '#e0a443', '#ff6b6b', '#a78bfa', '#22d3ee', '#f472b6', '#84cc16', '#fb923c', '#94a3b8'];

function drawCharts(by, m) {
  if (typeof Chart === 'undefined') return;   // library didn't load (offline)
  Chart.defaults.color = '#86a09a';
  Chart.defaults.borderColor = '#1c2c33';

  // Pie: this month's spending by category
  const names = Object.keys(by).filter(c => by[c] > 0);
  $('pie').hidden = !names.length;
  $('pieEmpty').hidden = names.length > 0;
  if (pieChart) pieChart.destroy();
  if (names.length) {
    pieChart = new Chart($('pie'), {
      type: 'pie',
      data: {
        labels: names,
        datasets: [{
          data: names.map(c => by[c] / 100),
          backgroundColor: names.map((_, i) => PALETTE[i % PALETTE.length]),
          borderColor: '#0c1418'
        }]
      },
      options: {
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'right' },
          tooltip: { callbacks: { label: ctx => ' ' + ctx.label + ': ' + money(Math.round(ctx.parsed * 100)) } }
        }
      }
    });
  }

  // Bar: total expenses for the 6 months ending at the selected month
  const [y, mo] = m.split('-').map(Number);
  const keys = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(y, mo - 1 - i, 1);
    keys.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'));
  }
  const totals = keys.map(k =>
    tx.filter(t => t.type === 'out' && t.date.startsWith(k)).reduce((s, t) => s + t.cents, 0) / 100
  );
  if (barChart) barChart.destroy();
  barChart = new Chart($('bars'), {
    type: 'bar',
    data: {
      labels: keys,
      datasets: [{ data: totals, backgroundColor: '#3b9eff', borderRadius: 4 }]
    },
    options: {
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: ctx => ' ' + money(Math.round(ctx.parsed.y * 100)) } }
      },
      scales: { y: { beginAtZero: true, ticks: { callback: v => '$' + v } } }
    }
  });
}

// ---------- Render ----------
function render() {
  const m = $('month').value;
  const rows = tx.filter(t => t.date.startsWith(m)).sort((a, b) => b.date.localeCompare(a.date));

  const inc = rows.filter(t => t.type === 'in').reduce((s, t) => s + t.cents, 0);
  const out = rows.filter(t => t.type === 'out').reduce((s, t) => s + t.cents, 0);
  $('bal').textContent = money(inc - out);
  $('inc').textContent = 'In ' + money(inc);
  $('exp').textContent = 'Out ' + money(out);

  // Spending per category
  const by = {};
  rows.filter(t => t.type === 'out').forEach(t => by[t.category] = (by[t.category] || 0) + t.cents);
  Object.keys(budgets).forEach(c => { if (!(c in by)) by[c] = 0; });
  const names = Object.keys(by).sort((a, b) => by[b] - by[a]);

  $('cb').innerHTML = names.length ? names.map(c => {
    const lim = budgets[c] || 0;
    const pct = lim ? by[c] / lim : (out ? by[c] / out : 0);
    const cls = lim ? (pct > 1 ? 'over' : pct >= 0.8 ? 'warn' : '') : '';
    return `<div class="cat">
      <div class="top">
        <span>${esc(c)} <span class="note">${money(by[c])}${lim ? ' of ' + money(lim) : ''}</span></span>
        <input class="lim" data-c="${esc(c)}" type="number" min="0" step="1" placeholder="Limit"
               value="${lim ? lim / 100 : ''}" aria-label="Monthly limit for ${esc(c)}">
      </div>
      <div class="bar ${cls}"><i style="width:${Math.min(100, pct * 100)}%"></i></div>
    </div>`;
  }).join('') : '<div class="empty">No spending yet this month. Add an expense above.</div>';

  // Transaction list
  $('list').innerHTML = rows.length ? rows.map(t => `<li>
      <span>${esc(t.category)}<div class="note">${t.date}${t.note ? ' · ' + esc(t.note) : ''}</div></span>
      <span class="${t.type}">${t.type === 'in' ? '+' : '-'}${money(t.cents)}
        <button data-del="${t.id}" aria-label="Delete transaction">✕</button></span>
    </li>`).join('') : '<li class="empty">No transactions this month.</li>';

  fillCats();
  drawCharts(by, m);
}

// ---------- Add and delete ----------
$('add').onclick = () => {
  const cents = Math.round(parseFloat($('amt').value) * 100);
  const category = $('catsel').value === '__other' ? $('cat').value.trim() : $('catsel').value;
  const date = $('date').value || today();

  if (!(cents > 0)) { $('err').textContent = 'Enter an amount greater than zero.'; return; }
  if (!category) { $('err').textContent = 'Enter a category, such as Pets or Gifts.'; return; }

  const [y, mo, d] = date.split('-').map(Number);
  const count = $('rep').checked ? 12 : 1;

  for (let i = 0; i < count; i++) {
    const lastDay = new Date(y, mo + i, 0).getDate();      // handles short months
    const dt = new Date(y, mo - 1 + i, Math.min(d, lastDay));
    const iso = dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
    tx.push({
      id: Date.now() + Math.random(),
      type: $('type').value,
      cents,
      category,
      date: iso,
      note: $('desc').value.trim()
    });
  }

  $('err').textContent = '';
  $('amt').value = '';
  $('desc').value = '';
  $('cat').value = '';
  $('rep').checked = false;
  $('month').value = date.slice(0, 7);
  save();
  render();
};

$('list').onclick = e => {
  const id = e.target.dataset.del;
  if (id) {
    tx = tx.filter(t => String(t.id) !== id);
    save();
    render();
  }
};

// ---------- Category limits ----------
$('cb').onchange = e => {
  const c = e.target.dataset.c;
  if (!c) return;
  const v = Math.round(parseFloat(e.target.value) * 100);
  if (v > 0) budgets[c] = v; else delete budgets[c];
  save();
  render();
};

$('month').onchange = render;

// ---------- CSV export ----------
$('exp-csv').onclick = () => {
  const quote = v => /[",\n]/.test(v) ? '"' + String(v).replace(/"/g, '""') + '"' : v;
  $('csv').value = 'date,type,category,amount,note\n' +
    tx.map(t => [t.date, t.type, t.category, (t.cents / 100).toFixed(2), t.note].map(quote).join(',')).join('\n');
  $('msg').textContent = 'Copy this text to back up your data.';
};

// ---------- CSV import ----------
function parseLine(l) {
  const r = [];
  let cur = '', q = false;
  for (let i = 0; i < l.length; i++) {
    const ch = l[i];
    if (q) {
      if (ch == '"' && l[i + 1] == '"') { cur += '"'; i++; }
      else if (ch == '"') q = false;
      else cur += ch;
    } else if (ch == '"') q = true;
    else if (ch == ',') { r.push(cur); cur = ''; }
    else cur += ch;
  }
  r.push(cur);
  return r;
}

$('imp-csv').onclick = () => {
  let n = 0;
  $('csv').value.split('\n').slice(1).forEach(l => {
    if (!l.trim()) return;
    const [date, type, category, amt, note = ''] = parseLine(l);
    const cents = Math.round(parseFloat(amt) * 100);
    if (/^\d{4}-\d{2}-\d{2}$/.test(date) && (type === 'in' || type === 'out') && category && cents > 0) {
      tx.push({ id: Date.now() + Math.random(), type, cents, category, date, note });
      n++;
    }
  });
  $('msg').textContent = n
    ? `Imported ${n} transaction${n > 1 ? 's' : ''}.`
    : 'Nothing imported. Use the header row: date,type,category,amount,note.';
  save();
  render();
};

// ---------- Clear ----------
$('clr').onclick = () => {
  if (confirm('Delete all transactions and limits?')) {
    tx = [];
    budgets = {};
    save();
    render();
  }
};

// ---------- Start ----------
load();
$('date').value = today();
$('month').value = today().slice(0, 7);
render();