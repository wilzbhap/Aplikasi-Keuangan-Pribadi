(function () {
  const { icon, illustrations, store, renderBarChartSVG, renderDonutChartSVG, CATEGORY_ICON_OPTIONS, COLOR_OPTIONS } = window.Dompetku;

  const DONUT_COLORS = ['#5656D1', '#7575E4', '#9A9AF0', '#BDBDF7', '#DCDCFB', '#EAEAFD'];
  const SHEETS_CFG_KEY = 'dompetku_sheets_cfg_v1';

  function loadSheetsCfg() {
    try {
      const raw = localStorage.getItem(SHEETS_CFG_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* ignore */ }
    return { url: '', apiKey: '', autoSync: false, lastSyncedAt: '' };
  }

  function saveSheetsCfg(cfg) {
    try { localStorage.setItem(SHEETS_CFG_KEY, JSON.stringify(cfg)); } catch (e) { /* ignore */ }
  }

  const appState = {
    data: store.loadState(),
    sheetsCfg: loadSheetsCfg(),
    syncBusy: false,
    view: 'dashboard',
    prevView: 'dashboard',
    search: '',
    txFilterType: 'all',
    activityType: 'expense',
    activityPeriod: 'weekly',
    selectedBarIdx: -1,
    categoryTab: 'expense',
    editingTxId: null,
    txDraftType: 'expense',
    txDraftMoreOpen: false,
    txDraftValues: null,
    dashboardBarIdx: -1
  };

  let autoSyncTimer = null;

  function persist(skipSync) {
    store.saveState(appState.data);
    if (!skipSync && appState.sheetsCfg.url && appState.sheetsCfg.autoSync) {
      clearTimeout(autoSyncTimer);
      autoSyncTimer = setTimeout(() => {
        pushToGoogleSheets(true);
      }, 1500);
    }
  }

  async function testGoogleSheets() {
    const url = (appState.sheetsCfg.url || '').trim();
    if (!url) {
      showToast('Masukkan Web App URL (/exec) Google Apps Script terlebih dahulu.', 'warning');
      return;
    }
    try {
      const sep = url.includes('?') ? '&' : '?';
      const keyQ = appState.sheetsCfg.apiKey ? '&apiKey=' + encodeURIComponent(appState.sheetsCfg.apiKey) : '';
      const res = await fetch(`${url}${sep}action=health${keyQ}`);
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || 'Koneksi ditolak');
      showToast(`Terhubung ke "${json.spreadsheetName}"!`, 'success');
    } catch (err) {
      showToast('Gagal terhubung ke Google Sheets: ' + err.message, 'error');
    }
  }

  async function pullFromGoogleSheets() {
    const url = (appState.sheetsCfg.url || '').trim();
    if (!url) {
      showToast('Masukkan Web App URL (/exec) terlebih dahulu.', 'warning');
      return;
    }
    appState.syncBusy = true;
    showToast('Menarik data dari Google Sheets...', 'info');
    try {
      const sep = url.includes('?') ? '&' : '?';
      const keyQ = appState.sheetsCfg.apiKey ? '&apiKey=' + encodeURIComponent(appState.sheetsCfg.apiKey) : '';
      const res = await fetch(`${url}${sep}action=getAll${keyQ}`);
      const json = await res.json();
      if (!json.ok || !json.data) throw new Error(json.error || 'Format data tidak valid');
      appState.data = json.data;
      appState.sheetsCfg.lastSyncedAt = new Date().toLocaleString('id-ID');
      saveSheetsCfg(appState.sheetsCfg);
      persist(true);
      showToast('Data berhasil ditarik dari Google Sheets!', 'success');
      render();
    } catch (err) {
      showToast('Gagal menarik data: ' + err.message, 'error');
    } finally {
      appState.syncBusy = false;
    }
  }

  async function pushToGoogleSheets(silent) {
    const url = (appState.sheetsCfg.url || '').trim();
    if (!url) {
      if (!silent) showToast('Masukkan Web App URL (/exec) terlebih dahulu.', 'warning');
      return;
    }
    appState.syncBusy = true;
    if (!silent) showToast('Mengirim data ke Google Sheets...', 'info');
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'saveAll',
          apiKey: appState.sheetsCfg.apiKey || '',
          payload: appState.data
        })
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || 'Gagal menyimpan');
      appState.sheetsCfg.lastSyncedAt = new Date().toLocaleString('id-ID');
      saveSheetsCfg(appState.sheetsCfg);
      if (!silent) showToast('Seluruh data berhasil tersimpan di Google Sheets!', 'success');
      if (appState.view === 'profile') render();
    } catch (err) {
      showToast('Sinkronisasi Sheets gagal: ' + err.message, 'error');
    } finally {
      appState.syncBusy = false;
    }
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getWallet(id) {
    return appState.data.wallets.find(w => w.id === id) || null;
  }

  function getCategory(id) {
    return appState.data.categories.find(c => c.id === id) || null;
  }

  function getBudgetAlerts() {
    const prog = store.computeBudgetProgress(appState.data, appState.data.ui.activeMonth);
    return prog.filter(b => b.status === 'warning' || b.status === 'exceeded');
  }

  function walletTypeLabel(type) {
    const map = { cash: 'Uang Tunai', bank: 'Rekening Bank', ewallet: 'E-Wallet', investment: 'Investasi', other: 'Lainnya' };
    return map[type] || 'Dompet';
  }

  function showToast(msg, type) {
    const root = document.getElementById('toastRoot');
    if (!root) return;
    const el = document.createElement('div');
    el.className = 'toast ' + (type || 'info');
    el.innerHTML = `<span class="toast-dot"></span><span>${esc(msg)}</span>`;
    root.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(-8px)';
      el.style.transition = 'all 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 3200);
  }

  function triggerWiggle(el) {
    if (!el) return;
    el.classList.remove('wiggle-tap');
    void el.offsetWidth;
    el.classList.add('wiggle-tap');
    setTimeout(() => el.classList.remove('wiggle-tap'), 550);
  }

  function playGentlePing() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.45);
    } catch (e) { /* abaikan bila diblokir autoplay */ }
  }

  function notifyBrowser(title, body) {
    if ('Notification' in window && Notification.permission === 'granted') {
      try { new Notification(title, { body }); } catch (e) { /* ignore */ }
    }
  }

  /* ========================================================================
     NAVIGATION & SHELL
     ======================================================================== */
  function navigate(view, opts) {
    opts = opts || {};
    if (view === 'add-tx') {
      appState.prevView = appState.view === 'add-tx' ? (appState.prevView || 'dashboard') : appState.view;
      appState.editingTxId = opts.txId || null;
      appState.txDraftValues = null;
      if (opts.txId) {
        const tx = appState.data.transactions.find(t => t.id === opts.txId);
        appState.txDraftType = tx ? tx.type : 'expense';
        appState.txDraftMoreOpen = !!(tx && (tx.detail || tx.location || tx.adminFee > 0));
      } else {
        appState.txDraftType = opts.type || 'expense';
        appState.txDraftMoreOpen = false;
      }
    }
    appState.view = view;
    if (opts.resetSearch) appState.search = '';
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function hydrateNav() {
    document.querySelectorAll('#bottomNav [data-icon]').forEach(el => {
      el.innerHTML = icon(el.getAttribute('data-icon'));
    });

    const sidebarAvatar = document.getElementById('sidebarAvatar');
    if (sidebarAvatar) sidebarAvatar.innerHTML = illustrations.avatarWilliam();

    const alerts = getBudgetAlerts().length;
    const sidebarItems = [
      { id: 'dashboard', label: 'Dashboard', ic: 'home' },
      { id: 'transactions', label: 'Transaksi', ic: 'list' },
      { id: 'activities', label: 'Statistik', ic: 'chart' },
      { id: 'wallets', label: 'Dompet', ic: 'wallet' },
      { id: 'budgets', label: 'Anggaran', ic: 'target', badge: alerts > 0 ? alerts : 0 },
      { id: 'savings', label: 'Target Tabungan', ic: 'piggy' },
      { id: 'categories', label: 'Kategori', ic: 'grid' },
      { id: 'reminders', label: 'Pengingat', ic: 'bell' },
      { id: 'database', label: 'Struktur DB', ic: 'database' }
    ];

    const nav = document.getElementById('sidebarNav');
    if (nav) {
      nav.innerHTML = sidebarItems.map(item => `
        <button class="snav-item ${appState.view === item.id ? 'active' : ''}" data-action="go-view" data-view="${item.id}" type="button">
          ${icon(item.ic)}
          <span>${item.label}</span>
          ${item.badge ? `<span class="snav-badge">${item.badge}</span>` : ''}
        </button>
      `).join('');
    }

    const activeMap = {
      dashboard: 'dashboard',
      transactions: 'dashboard',
      activities: 'activities',
      wallets: 'wallets',
      budgets: 'profile',
      savings: 'profile',
      categories: 'profile',
      reminders: 'profile',
      database: 'profile',
      profile: 'profile'
    };
    const bActive = activeMap[appState.view] || '';
    document.querySelectorAll('#bottomNav .bnav-item').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-view') === bActive);
    });
  }

  /* ========================================================================
     SHARED UI BUILDERS
     ======================================================================== */
  function getActiveWalletLabel() {
    if (appState.data.ui.activeWalletId === 'all') return 'Semua Dompet';
    const w = getWallet(appState.data.ui.activeWalletId);
    return w ? w.name : 'Semua Dompet';
  }

  function renderTransactionListMarkup(txs, limit) {
    const list = limit ? txs.slice(0, limit) : txs;
    if (list.length === 0) {
      return `
        <div class="empty-state">
          <div class="empty-illus wiggle-gentle">${illustrations.wallet3d()}</div>
          <div class="empty-title">Belum ada transaksi</div>
          <div class="empty-desc">Tekan tombol <strong>+</strong> di tengah bawah untuk mencatat pemasukan, pengeluaran, atau transfer pertamamu.</div>
        </div>`;
    }

    // Group by tanggal
    const groups = [];
    const map = {};
    list.forEach(tx => {
      const label = store.formatDateGroup(tx.date);
      if (!map[label]) {
        map[label] = { label, items: [], net: 0 };
        groups.push(map[label]);
      }
      map[label].items.push(tx);
      const amt = Number(tx.amount) || 0;
      const fee = Number(tx.adminFee) || 0;
      if (tx.type === 'income') map[label].net += amt;
      else if (tx.type === 'expense') map[label].net -= (amt + fee);
    });

    return groups.map(g => {
      const netStr = g.net === 0
        ? 'Transfer'
        : (g.net > 0 ? '+' : '-') + store.formatRp(Math.abs(g.net));

      return `
        <div class="tx-group">
          <div class="tx-group-header">
            <span>${esc(g.label)}</span>
            <span class="tx-group-net">${esc(netStr)}</span>
          </div>
          <div class="tx-list">
            ${g.items.map(tx => renderTxRow(tx)).join('')}
          </div>
        </div>`;
    }).join('');
  }

  function renderTxRow(tx) {
    const isTransfer = tx.type === 'transfer';
    const cat = isTransfer ? null : getCategory(tx.categoryId);
    const wFrom = getWallet(tx.walletId);
    const wTo = isTransfer ? getWallet(tx.toWalletId) : null;

    const title = isTransfer
      ? 'Transfer Antar Dompet'
      : (cat ? cat.name : (tx.type === 'income' ? 'Pemasukan' : 'Pengeluaran'));

    const subDefault = isTransfer
      ? `${wFrom ? wFrom.name : '-'} → ${wTo ? wTo.name : '-'}`
      : (wFrom ? wFrom.name : '');
    const subtitle = tx.note ? (isTransfer ? `${tx.note} • ${subDefault}` : tx.note) : subDefault;

    const iconName = isTransfer ? 'arrowLeftRight' : (cat ? cat.icon : 'tag');
    const iconColor = isTransfer ? '#3B6FD8' : (cat ? cat.color : '#6464D9');
    const iconBg = isTransfer ? '#EAF1FD' : (cat ? cat.bg : '#ECECFD');
    const totalAmt = (Number(tx.amount) || 0) + (tx.type === 'expense' ? (Number(tx.adminFee) || 0) : 0);

    return `
      <button class="tx-row" data-action="edit-tx" data-tx-id="${esc(tx.id)}" type="button">
        <div class="tx-icon-box" style="background:${esc(iconBg)};color:${esc(iconColor)};">
          ${icon(iconName)}
        </div>
        <div class="tx-info">
          <div class="tx-title">${esc(title)}</div>
          <div class="tx-note">${esc(subtitle)}</div>
        </div>
        <div class="tx-meta">
          <div class="tx-amount ${tx.type}">${tx.type === 'income' ? '+' : ''}${esc(store.formatRp(totalAmt))}</div>
          <div class="tx-time">${esc(store.formatTime(tx.date))}</div>
        </div>
      </button>`;
  }

  function getFilteredTransactions(opts) {
    opts = opts || {};
    const q = (opts.search || '').trim().toLowerCase();
    const wFilter = opts.walletId !== undefined ? opts.walletId : appState.data.ui.activeWalletId;
    const typeFilter = opts.type || 'all';

    return [...appState.data.transactions]
      .filter(tx => {
        if (wFilter && wFilter !== 'all') {
          if (tx.walletId !== wFilter && tx.toWalletId !== wFilter) return false;
        }
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (q) {
          const cat = getCategory(tx.categoryId);
          const w1 = getWallet(tx.walletId);
          const w2 = getWallet(tx.toWalletId);
          const hay = [
            tx.note, tx.detail, tx.location,
            cat ? cat.name : 'transfer',
            w1 ? w1.name : '',
            w2 ? w2.name : ''
          ].join(' ').toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }

  /* ========================================================================
     CHART DATA BUILDERS
     ======================================================================== */
  function buildBarSeries(type, period, walletId) {
    const now = new Date();
    const items = [];
    const activeTxs = appState.data.transactions.filter(t => {
      if (t.type !== type) return false;
      if (walletId && walletId !== 'all' && t.walletId !== walletId) return false;
      return true;
    });

    if (period === 'weekly') {
      // 7 hari terakhir (akhirnya hari ini)
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const total = activeTxs
          .filter(t => {
            const td = new Date(t.date);
            return td.getFullYear() === d.getFullYear() &&
              td.getMonth() === d.getMonth() &&
              td.getDate() === d.getDate();
          })
          .reduce((s, t) => s + (Number(t.amount) || 0) + (t.type === 'expense' ? (Number(t.adminFee) || 0) : 0), 0);
        items.push({ label: store.DAY_SHORT[d.getDay()], value: total });
      }
    } else if (period === 'monthly') {
      // 6 bulan terakhir
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const mKey = store.toMonthKey(d);
        const total = activeTxs
          .filter(t => store.toMonthKey(t.date) === mKey)
          .reduce((s, t) => s + (Number(t.amount) || 0) + (t.type === 'expense' ? (Number(t.adminFee) || 0) : 0), 0);
        items.push({ label: store.MONTH_NAMES[d.getMonth()].slice(0, 3), value: total });
      }
    } else {
      // 5 minggu dalam bulan aktif
      const [yy, mm] = appState.data.ui.activeMonth.split('-').map(Number);
      for (let w = 0; w < 5; w++) {
        const startDay = w * 7 + 1;
        const endDay = Math.min(31, startDay + 6);
        const total = activeTxs
          .filter(t => {
            const td = new Date(t.date);
            return td.getFullYear() === yy && (td.getMonth() + 1) === mm && td.getDate() >= startDay && td.getDate() <= endDay;
          })
          .reduce((s, t) => s + (Number(t.amount) || 0) + (t.type === 'expense' ? (Number(t.adminFee) || 0) : 0), 0);
        items.push({ label: 'M' + (w + 1), value: total });
      }
    }
    return items;
  }

  function buildDonutSegments(type, period, walletId) {
    const now = new Date();
    const activeTxs = appState.data.transactions.filter(t => {
      if (t.type !== type) return false;
      if (walletId && walletId !== 'all' && t.walletId !== walletId) return false;
      const td = new Date(t.date);
      if (period === 'weekly') {
        const diff = (now - td) / (1000 * 60 * 60 * 24);
        return diff >= -1 && diff <= 7;
      }
      if (period === 'monthly') {
        return store.toMonthKey(td) === appState.data.ui.activeMonth;
      }
      return td.getFullYear() === now.getFullYear();
    });

    const map = {};
    activeTxs.forEach(t => {
      const cat = getCategory(t.categoryId);
      const name = cat ? cat.name : 'Lainnya';
      const val = (Number(t.amount) || 0) + (t.type === 'expense' ? (Number(t.adminFee) || 0) : 0);
      map[name] = (map[name] || 0) + val;
    });

    const sorted = Object.entries(map)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    const total = sorted.reduce((s, x) => s + x.value, 0) || 1;
    let grouped = sorted;
    if (sorted.length > 4) {
      const top = sorted.slice(0, 3);
      const rest = sorted.slice(3).reduce((s, x) => s + x.value, 0);
      grouped = [...top, { name: 'Lainnya', value: rest }];
    }

    return grouped.map((item, idx) => ({
      ...item,
      pct: Math.round((item.value / total) * 100),
      color: DONUT_COLORS[idx % DONUT_COLORS.length]
    }));
  }

  /* ========================================================================
     VIEWS
     ======================================================================== */
  function renderDashboard() {
    const activeW = appState.data.ui.activeWalletId;
    const totalBal = store.computeTotalBalance(appState.data, activeW);
    const monthTotals = store.computeMonthTotals(appState.data, appState.data.ui.activeMonth, activeW);
    const alerts = getBudgetAlerts();
    const txs = getFilteredTransactions({ search: appState.search, walletId: activeW });
    const barData = buildBarSeries('expense', 'weekly', activeW);
    const defaultBarIdx = appState.dashboardBarIdx >= 0
      ? appState.dashboardBarIdx
      : barData.reduce((best, item, i) => item.value > barData[best].value ? i : best, 0);

    const firstAlert = alerts[0];
    const alertBannerHTML = firstAlert ? `
      <div class="alert-banner ${firstAlert.status === 'exceeded' ? 'danger' : ''}" data-action="go-view" data-view="budgets" role="button" tabindex="0">
        <div class="alert-banner-icon wiggle-bell">${icon('alert')}</div>
        <div class="alert-banner-text">
          <div class="alert-banner-title">
            ${firstAlert.status === 'exceeded' ? 'Anggaran Terlampaui!' : 'Peringatan Anggaran Hampir Habis'}
          </div>
          <div class="alert-banner-desc">
            ${esc(firstAlert.category.name)}: ${firstAlert.percent}% terpakai (${store.formatRp(firstAlert.spent)} / ${store.formatRp(firstAlert.limitAmount)})
            ${alerts.length > 1 ? ` (${alerts.length - 1} lainnya)` : ''}
          </div>
        </div>
        <span class="banner-chevron">${icon('chevronRight')}</span>
      </div>` : '';

    return `
      <div class="animate-in">
        <header class="top-header">
          <div>
            <div class="app-logo">Dompetku</div>
            <div class="app-greeting">Hai, ${esc(appState.data.user.fullName)}</div>
          </div>
          <div class="header-actions">
            <button class="icon-btn wiggle-bell" data-action="go-view" data-view="reminders" type="button" aria-label="Pengingat Keuangan">
              ${icon('bell')}
              ${appState.data.reminders.some(r => r.enabled) || alerts.length > 0 ? '<span class="notif-dot"></span>' : ''}
            </button>
            <button class="avatar-btn wiggle-gentle" data-action="go-view" data-view="profile" type="button" aria-label="Profil William Pratama">
              ${illustrations.avatarWilliam()}
            </button>
          </div>
        </header>

        <section class="balance-section">
          <div class="wallet-balance-row">
            <div>
              <div class="wallet-label">
                <span class="dot-indicator"></span>
                <span>${esc(getActiveWalletLabel())}</span>
              </div>
              <div class="balance-amount">${esc(store.formatRp(totalBal))}</div>
              <div class="balance-sub">${esc(store.formatMonthLabel(appState.data.ui.activeMonth))}</div>
            </div>
            <button class="btn-outline-sm wiggle-hover" data-action="open-wallet-picker" type="button">Ganti</button>
          </div>

          <div class="summary-pair">
            <button class="summary-card income" data-action="go-activity" data-activity-type="income" type="button">
              <div class="summary-arrow">${icon('arrowDownLeft')}</div>
              <div class="summary-content">
                <div class="summary-label">Pemasukan</div>
                <div class="summary-value">${esc(store.formatRp(monthTotals.income))}</div>
              </div>
            </button>
            <button class="summary-card expense" data-action="go-activity" data-activity-type="expense" type="button">
              <div class="summary-arrow">${icon('arrowUpRight')}</div>
              <div class="summary-content">
                <div class="summary-label">Pengeluaran</div>
                <div class="summary-value">${esc(store.formatRp(monthTotals.expense))}</div>
              </div>
            </button>
          </div>
        </section>

        <div class="quick-strip" aria-label="Pintasan Fitur">
          <button class="quick-pill" data-action="open-add-tx" data-tx-type="transfer" type="button">${icon('arrowLeftRight')}<span>Transfer</span></button>
          <button class="quick-pill ${alerts.length > 0 ? 'has-alert' : ''}" data-action="go-view" data-view="budgets" type="button">${icon('target')}<span>Anggaran${alerts.length > 0 ? ` (${alerts.length})` : ''}</span></button>
          <button class="quick-pill" data-action="go-view" data-view="savings" type="button">${icon('piggy')}<span>Tabungan</span></button>
          <button class="quick-pill" data-action="go-view" data-view="categories" type="button">${icon('grid')}<span>Kategori</span></button>
          <button class="quick-pill" data-action="go-view" data-view="reminders" type="button">${icon('bell')}<span>Pengingat</span></button>
        </div>

        ${alertBannerHTML}

        <section class="tx-sheet">
          <div class="sheet-handle" aria-hidden="true"></div>

          <div class="sheet-header">
            <h2 class="sheet-title">Transaksi</h2>
            <button class="link-btn" data-action="go-view" data-view="transactions" type="button">Lihat Semua</button>
          </div>

          <div class="search-box">
            <input id="dashSearchInput" type="search" placeholder="Cari transaksi, catatan, kategori..." value="${esc(appState.search)}" autocomplete="off" />
            <span class="search-icon">${icon('search')}</span>
          </div>

          <div id="dashTxContainer">
            ${renderTransactionListMarkup(txs, 6)}
          </div>

          <div class="chart-card" style="margin-top:20px;">
            <div class="chart-card-head">
              <div class="chart-card-title">Grafik Keuangan 7 Hari</div>
              <button class="link-btn" data-action="go-view" data-view="activities" type="button">Detail</button>
            </div>
            <div class="bar-chart-wrap" id="dashBarWrap">
              ${renderBarChartSVG(barData, defaultBarIdx)}
            </div>
          </div>
        </section>
      </div>`;
  }

  function renderTransactionsView() {
    const txs = getFilteredTransactions({
      search: appState.search,
      walletId: appState.data.ui.activeWalletId,
      type: appState.txFilterType
    });

    return `
      <div class="animate-in">
        <header class="sub-header">
          <button class="icon-btn" data-action="go-view" data-view="dashboard" type="button" aria-label="Kembali">${icon('chevronLeft')}</button>
          <h1>Semua Transaksi</h1>
          <div class="sub-header-right"></div>
        </header>

        <div class="page-pad">
          <div class="search-box">
            <input id="allSearchInput" type="search" placeholder="Cari transaksi, lokasi, dompet..." value="${esc(appState.search)}" autocomplete="off" />
            <span class="search-icon">${icon('search')}</span>
          </div>

          <div class="chip-row">
            ${[
              { id: 'all', label: 'Semua' },
              { id: 'income', label: 'Pemasukan' },
              { id: 'expense', label: 'Pengeluaran' },
              { id: 'transfer', label: 'Transfer' }
            ].map(c => `<button class="chip ${appState.txFilterType === c.id ? 'active' : ''}" data-action="set-tx-filter" data-filter="${c.id}" type="button">${c.label}</button>`).join('')}
            <button class="chip" data-action="open-wallet-picker" type="button">${esc(getActiveWalletLabel())}</button>
          </div>

          <div id="allTxContainer">
            ${renderTransactionListMarkup(txs)}
          </div>
        </div>
      </div>`;
  }

  function renderAddTxView() {
    const editing = appState.editingTxId
      ? appState.data.transactions.find(t => t.id === appState.editingTxId)
      : null;
    const draft = appState.txDraftValues;
    const type = appState.txDraftType;
    const isTransfer = type === 'transfer';

    const defaultWallet = (draft && draft.walletId) ||
      (editing && editing.walletId) ||
      (appState.data.ui.activeWalletId !== 'all' ? appState.data.ui.activeWalletId : (appState.data.wallets[0] && appState.data.wallets[0].id));
    const defaultToWallet = (draft && draft.toWalletId) ||
      (editing && editing.toWalletId) ||
      ((appState.data.wallets.find(w => w.id !== defaultWallet) || appState.data.wallets[0] || {}).id);

    const catOptions = appState.data.categories.filter(c => c.type === type);
    const defaultCat = (draft && draft.categoryId && catOptions.some(c => c.id === draft.categoryId))
      ? draft.categoryId
      : ((editing && editing.categoryId && catOptions.some(c => c.id === editing.categoryId))
        ? editing.categoryId
        : (catOptions[0] ? catOptions[0].id : ''));

    const defaultDateTime = (draft && draft.date) ||
      (editing ? store.toLocalDateTimeInput(editing.date) : store.toLocalDateTimeInput(new Date()));
    const defaultAmount = draft && draft.amount !== undefined ? draft.amount : (editing ? editing.amount : '');
    const defaultNote = draft && draft.note !== undefined ? draft.note : (editing ? (editing.note || '') : '');
    const defaultFee = draft && draft.adminFee !== undefined ? draft.adminFee : (editing ? (editing.adminFee || 0) : '');
    const defaultLocation = draft && draft.location !== undefined ? draft.location : (editing ? (editing.location || '') : '');
    const defaultDetail = draft && draft.detail !== undefined ? draft.detail : (editing ? (editing.detail || '') : '');

    return `
      <div class="animate-in">
        <header class="sub-header">
          <button class="icon-btn" data-action="go-back" type="button" aria-label="Kembali">${icon('chevronLeft')}</button>
          <h1>${editing ? 'Ubah Transaksi' : 'Tambah Transaksi'}</h1>
          <div class="sub-header-right"></div>
        </header>

        <form id="txForm" class="form-page" autocomplete="off">
          <div class="segmented" role="tablist" aria-label="Jenis Transaksi">
            <button type="button" class="seg-btn ${type === 'income' ? 'active' : ''}" data-action="set-tx-draft-type" data-type="income">Pemasukan</button>
            <button type="button" class="seg-btn ${type === 'expense' ? 'active' : ''}" data-action="set-tx-draft-type" data-type="expense">Pengeluaran</button>
            <button type="button" class="seg-btn ${type === 'transfer' ? 'active' : ''}" data-action="set-tx-draft-type" data-type="transfer">Transfer</button>
          </div>

          <div class="form-group">
            <label class="form-label" for="txAmount">Nominal</label>
            <div class="input-wrap">
              <span class="amount-prefix">Rp</span>
              <input id="txAmount" name="amount" type="number" min="1" step="any" required class="form-input amount-input has-icon" placeholder="0" value="${esc(defaultAmount)}" />
              <span class="input-suffix">${icon('money')}</span>
            </div>
          </div>

          ${!isTransfer ? `
          <div class="form-group">
            <label class="form-label" for="txCategory">Kategori</label>
            <select id="txCategory" name="categoryId" class="form-select" required>
              ${catOptions.map(c => `<option value="${esc(c.id)}" ${c.id === defaultCat ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
            </select>
          </div>` : ''}

          <div class="form-group">
            <label class="form-label" for="txDate">Tanggal & Waktu</label>
            <div class="input-wrap">
              <input id="txDate" name="date" type="datetime-local" required class="form-input" value="${esc(defaultDateTime)}" />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="txNote">Catatan</label>
            <input id="txNote" name="note" type="text" class="form-input" placeholder="${isTransfer ? 'Misal: Top up saldo e-wallet' : 'Misal: Makan siang, Parkir, Gaji...'}" value="${esc(defaultNote)}" />
          </div>

          <div class="form-group">
            <label class="form-label" for="txWallet">${isTransfer ? 'Dari Dompet' : 'Dompet'}</label>
            <select id="txWallet" name="walletId" class="form-select" required>
              ${appState.data.wallets.map(w => `<option value="${esc(w.id)}" ${w.id === defaultWallet ? 'selected' : ''}>${esc(w.name)} (${esc(store.formatRp(store.computeWalletBalance(appState.data, w.id)))})</option>`).join('')}
            </select>
          </div>

          ${isTransfer ? `
          <div class="form-group">
            <label class="form-label" for="txToWallet">Ke Dompet</label>
            <select id="txToWallet" name="toWalletId" class="form-select" required>
              ${appState.data.wallets.map(w => `<option value="${esc(w.id)}" ${w.id === defaultToWallet ? 'selected' : ''}>${esc(w.name)} (${esc(store.formatRp(store.computeWalletBalance(appState.data, w.id)))})</option>`).join('')}
            </select>
          </div>` : ''}

          <button type="button" class="more-detail-toggle" data-action="toggle-more-detail">
            <span>Detail Tambahan</span>
            <span style="display:flex;transform:rotate(${appState.txDraftMoreOpen ? '180deg' : '0deg'});transition:transform 0.18s;">${icon('chevronDown')}</span>
          </button>

          ${appState.txDraftMoreOpen ? `
          <div class="more-detail-panel">
            ${type !== 'income' ? `
            <div class="form-group" style="margin-top:8px;">
              <label class="form-label" for="txFee">Biaya Admin (opsional)</label>
              <div class="input-wrap">
                <span class="amount-prefix">Rp</span>
                <input id="txFee" name="adminFee" type="number" min="0" step="any" class="form-input amount-input" placeholder="0" value="${esc(defaultFee)}" />
              </div>
            </div>` : ''}
            <div class="form-group">
              <label class="form-label" for="txLocation">Lokasi (opsional)</label>
              <input id="txLocation" name="location" type="text" class="form-input" placeholder="Misal: Kemang, Tokopedia, m-BCA" value="${esc(defaultLocation)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="txDetail">Deskripsi Lengkap (opsional)</label>
              <textarea id="txDetail" name="detail" class="form-textarea" placeholder="Tambahkan rincian tambahan...">${esc(defaultDetail)}</textarea>
            </div>
          </div>` : ''}

          <div style="margin-top:22px;">
            <button type="submit" class="btn-primary">Simpan</button>
          </div>

          ${editing ? `
          <div style="margin-top:10px;">
            <button type="button" class="btn-danger" data-action="delete-tx" data-tx-id="${esc(editing.id)}"><span>Hapus Transaksi</span></button>
          </div>` : ''}
        </form>
      </div>`;
  }

  function renderActivitiesView() {
    const activeW = appState.data.ui.activeWalletId;
    const totalBal = store.computeTotalBalance(appState.data, activeW);
    const barItems = buildBarSeries(appState.activityType, appState.activityPeriod, activeW);
    const maxIdx = barItems.reduce((best, item, i) => item.value > barItems[best].value ? i : best, 0);
    const selectedIdx = appState.selectedBarIdx >= 0 && appState.selectedBarIdx < barItems.length ? appState.selectedBarIdx : maxIdx;
    const segments = buildDonutSegments(appState.activityType, appState.activityPeriod, activeW);
    const segTotal = segments.reduce((s, x) => s + x.value, 0);

    return `
      <div class="animate-in">
        <header class="sub-header">
          <div></div>
          <h1>Aktivitas</h1>
          <div class="sub-header-right"></div>
        </header>

        <div class="page-pad">
          <div class="wallet-balance-row" style="margin-bottom:14px;">
            <div>
              <div class="wallet-label"><span class="dot-indicator"></span><span>${esc(getActiveWalletLabel())}</span></div>
              <div class="balance-amount">${esc(store.formatRp(totalBal))}</div>
            </div>
            <button class="btn-outline-sm wiggle-hover" data-action="open-wallet-picker" type="button">Ganti</button>
          </div>

          <div class="segmented" style="margin-bottom:4px;">
            <button type="button" class="seg-btn ${appState.activityType === 'income' ? 'active' : ''}" data-action="set-activity-type" data-type="income">Pemasukan</button>
            <button type="button" class="seg-btn ${appState.activityType === 'expense' ? 'active' : ''}" data-action="set-activity-type" data-type="expense">Pengeluaran</button>
          </div>

          <div class="chart-card">
            <div class="chart-card-head">
              <div class="chart-card-title">Statistik</div>
              <select class="period-select" id="activityPeriodSelect" aria-label="Pilih periode grafik">
                <option value="weekly" ${appState.activityPeriod === 'weekly' ? 'selected' : ''}>Mingguan</option>
                <option value="monthly" ${appState.activityPeriod === 'monthly' ? 'selected' : ''}>Bulanan</option>
                <option value="yearly" ${appState.activityPeriod === 'yearly' ? 'selected' : ''}>Per Minggu (Bln)</option>
              </select>
            </div>
            <div class="bar-chart-wrap" id="activityBarWrap">
              ${renderBarChartSVG(barItems, selectedIdx)}
            </div>
          </div>

          <div class="chart-card">
            <div class="chart-card-head">
              <div class="chart-card-title">Distribusi Transaksi</div>
              <span style="font-size:12px;font-weight:700;color:var(--primary);">${esc(store.formatCompact(segTotal))}</span>
            </div>
            <div class="donut-layout">
              <div class="donut-box">
                ${renderDonutChartSVG(segments)}
                <div class="donut-center">
                  <div class="donut-center-label">Total</div>
                  <div class="donut-center-val">${esc(store.formatCompact(segTotal))}</div>
                </div>
              </div>
              <div class="donut-legend">
                ${segments.length === 0
                  ? '<div style="font-size:12.5px;color:var(--text-muted);">Belum ada data pada periode ini.</div>'
                  : segments.map(s => `
                    <div class="legend-item">
                      <div class="legend-left">
                        <span class="legend-dot" style="background:${s.color};"></span>
                        <span class="legend-name">${esc(s.name)}</span>
                      </div>
                      <span class="legend-pct">${s.pct}%</span>
                    </div>`).join('')}
              </div>
            </div>
          </div>
        </div>
      </div>`;
  }

  function renderWalletsView() {
    const total = store.computeTotalBalance(appState.data, 'all');

    return `
      <div class="animate-in">
        <header class="sub-header">
          <div></div>
          <h1>Dompet Saya</h1>
          <div class="sub-header-right"></div>
        </header>

        <div class="page-pad">
          <div class="hero-banner">
            <div class="hero-banner-content">
              <div class="hero-banner-label">Total Semua Dompet</div>
              <div class="hero-banner-value">${esc(store.formatRp(total))}</div>
              <div class="hero-banner-sub">${appState.data.wallets.length} sumber dana aktif terkelola rapi.</div>
            </div>
            <div class="hero-illustration wiggle-float" data-action="wiggle-self">${illustrations.wallet3d()}</div>
          </div>

          <div class="btn-row" style="margin-bottom:16px;">
            <button class="btn-primary" style="height:44px;font-size:13.5px;" data-action="open-wallet-modal" type="button"><span>Tambah Dompet</span></button>
            <button class="btn-secondary" style="height:44px;font-size:13.5px;" data-action="open-add-tx" data-tx-type="transfer" type="button"><span>Transfer</span></button>
          </div>

          <div class="card-stack">
            ${appState.data.wallets.map(w => {
              const bal = store.computeWalletBalance(appState.data, w.id);
              return `
                <div class="soft-card wallet-card">
                  <div class="wallet-badge wiggle-hover" style="background:${esc(w.color || '#6464D9')};">
                    ${icon(w.icon || 'wallet')}
                  </div>
                  <div class="wallet-meta">
                    <div class="wallet-name">${esc(w.name)}</div>
                    <div class="wallet-type">${esc(walletTypeLabel(w.type))}${w.accountNumber ? ' • ' + esc(w.accountNumber) : ''}</div>
                  </div>
                  <div class="wallet-right">
                    <div class="wallet-amount">${esc(store.formatRp(bal))}</div>
                    <div class="wallet-actions-inline">
                      <button class="mini-btn" data-action="filter-wallet" data-wallet-id="${esc(w.id)}" type="button">Lihat</button>
                      <button class="mini-btn" data-action="open-wallet-modal" data-wallet-id="${esc(w.id)}" type="button">Ubah</button>
                      ${appState.data.wallets.length > 1 ? `<button class="mini-btn danger" data-action="delete-wallet" data-wallet-id="${esc(w.id)}" type="button">Hapus</button>` : ''}
                    </div>
                  </div>
                </div>`;
            }).join('')}
          </div>
        </div>
      </div>`;
  }

  function renderBudgetsView() {
    const mKey = appState.data.ui.activeMonth;
    const budgets = store.computeBudgetProgress(appState.data, mKey);
    const totalLimit = budgets.reduce((s, b) => s + Number(b.limitAmount), 0);
    const totalSpent = budgets.reduce((s, b) => s + b.spent, 0);
    const overallPct = totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0;
    const alertCount = budgets.filter(b => b.status !== 'safe').length;

    return `
      <div class="animate-in">
        <header class="sub-header">
          <button class="icon-btn" data-action="go-view" data-view="dashboard" type="button" aria-label="Kembali">${icon('chevronLeft')}</button>
          <h1>Anggaran Bulanan</h1>
          <div class="sub-header-right"></div>
        </header>

        <div class="page-pad">
          <div class="month-bar">
            <button class="icon-btn" data-action="shift-month" data-delta="-1" type="button" aria-label="Bulan sebelumnya">${icon('chevronLeft')}</button>
            <div class="month-label">${esc(store.formatMonthLabel(mKey))}</div>
            <button class="icon-btn" data-action="shift-month" data-delta="1" type="button" aria-label="Bulan berikutnya">${icon('chevronRight')}</button>
          </div>

          <div class="soft-card" style="margin-bottom:14px;">
            <div class="budget-head">
              <div>
                <div style="font-size:12px;font-weight:600;color:var(--text-muted);">Total Terpakai</div>
                <div style="font-size:20px;font-weight:800;margin-top:2px;">${esc(store.formatRp(totalSpent))}</div>
              </div>
              <span class="status-badge ${overallPct >= 100 ? 'exceeded' : overallPct >= 80 ? 'warning' : 'safe'}">
                ${overallPct}% dari ${esc(store.formatCompact(totalLimit))}
              </span>
            </div>
            <div class="progress-track">
              <div class="progress-fill ${overallPct >= 100 ? 'danger' : overallPct >= 80 ? 'warning' : ''}" style="width:${Math.min(100, overallPct)}%;"></div>
            </div>
            ${alertCount > 0 ? `<div style="font-size:12px;font-weight:600;color:var(--warning);margin-top:9px;">${alertCount} anggaran hampir habis atau sudah melebihi batas.</div>` : ''}
          </div>

          <button class="btn-primary" style="height:44px;font-size:13.5px;margin-bottom:14px;" data-action="open-budget-modal" type="button"><span>Atur Anggaran Kategori</span></button>

          <div class="card-stack">
            ${budgets.length === 0 ? `
              <div class="empty-state">
                <div class="empty-title">Belum ada anggaran bulan ini</div>
                <div class="empty-desc">Buat batas pengeluaran seperti Makanan Rp500.000/bulan agar pengeluaran lebih terkontrol.</div>
              </div>` : budgets.map(b => {
              const fillCls = b.status === 'exceeded' ? 'danger' : b.status === 'warning' ? 'warning' : '';
              const badgeTxt = b.status === 'exceeded' ? 'Melebihi' : b.status === 'warning' ? 'Hampir Habis' : 'Aman';
              return `
                <div class="soft-card">
                  <div class="budget-head">
                    <div class="budget-left">
                      <div class="tx-icon-box" style="background:${esc(b.category.bg)};color:${esc(b.category.color)};width:40px;height:40px;">
                        ${icon(b.category.icon)}
                      </div>
                      <div>
                        <div style="font-size:14px;font-weight:700;">${esc(b.category.name)}</div>
                        <div style="font-size:11.5px;color:var(--text-muted);">Batas ${esc(store.formatRp(b.limitAmount))}/bln</div>
                      </div>
                    </div>
                    <span class="status-badge ${b.status}">${badgeTxt} ${b.percent}%</span>
                  </div>
                  <div class="progress-track">
                    <div class="progress-fill ${fillCls}" style="width:${Math.min(100, b.percent)}%;"></div>
                  </div>
                  <div class="progress-meta">
                    <span>Terpakai: <strong>${esc(store.formatRp(b.spent))}</strong></span>
                    <span>${b.overAmount > 0 ? `<strong style="color:var(--expense);">Lebih ${esc(store.formatRp(b.overAmount))}</strong>` : `Sisa: <strong>${esc(store.formatRp(b.remaining))}</strong>`}</span>
                  </div>
                  <div class="wallet-actions-inline" style="margin-top:10px;">
                    <button class="mini-btn" data-action="open-budget-modal" data-budget-id="${esc(b.id)}" type="button">Ubah</button>
                    <button class="mini-btn danger" data-action="delete-budget" data-budget-id="${esc(b.id)}" type="button">Hapus</button>
                  </div>
                </div>`;
            }).join('')}
          </div>
        </div>
      </div>`;
  }

  function renderSavingsView() {
    const goals = appState.data.savingsGoals;
    const totalSaved = goals.reduce((s, g) => s + (Number(g.currentAmount) || 0), 0);
    const totalTarget = goals.reduce((s, g) => s + (Number(g.targetAmount) || 0), 0);

    return `
      <div class="animate-in">
        <header class="sub-header">
          <button class="icon-btn" data-action="go-view" data-view="dashboard" type="button" aria-label="Kembali">${icon('chevronLeft')}</button>
          <h1>Target Tabungan</h1>
          <div class="sub-header-right"></div>
        </header>

        <div class="page-pad">
          <div class="hero-banner">
            <div class="hero-banner-content">
              <div class="hero-banner-label">Total Tabungan</div>
              <div class="hero-banner-value">${esc(store.formatRp(totalSaved))}</div>
              <div class="hero-banner-sub">Dari total target ${esc(store.formatRp(totalTarget))}</div>
            </div>
            <div class="hero-illustration wiggle-gentle" data-action="wiggle-self">${illustrations.piggyBank()}</div>
          </div>

          <button class="btn-primary" style="height:44px;font-size:13.5px;margin-bottom:14px;" data-action="open-goal-modal" type="button"><span>Tambah Target Tabungan</span></button>

          <div class="card-stack">
            ${goals.length === 0 ? `
              <div class="empty-state">
                <div class="empty-title">Belum ada target tabungan</div>
                <div class="empty-desc">Mulai susun impianmu seperti dana darurat, liburan, atau gadget baru.</div>
              </div>` : goals.map(g => {
              const pct = Math.min(100, Math.round(((Number(g.currentAmount) || 0) / Math.max(Number(g.targetAmount) || 1, 1)) * 100));
              const done = (Number(g.currentAmount) || 0) >= (Number(g.targetAmount) || 1);
              return `
                <div class="soft-card">
                  <div class="budget-head">
                    <div class="budget-left">
                      <div class="tx-icon-box" style="background:${esc(g.color || '#6464D9')}22;color:${esc(g.color || '#6464D9')};">
                        ${icon('piggy')}
                      </div>
                      <div>
                        <div style="font-size:14.5px;font-weight:700;">${esc(g.name)}</div>
                        <div style="font-size:11.5px;color:var(--text-muted);">${g.targetDate ? 'Target: ' + esc(store.formatFullDate(g.targetDate)) : 'Tanpa tenggat'}</div>
                      </div>
                    </div>
                    <span class="status-badge ${done ? 'completed' : 'safe'}">${done ? 'Tercapai' : pct + '%'}</span>
                  </div>
                  ${g.note ? `<div style="font-size:12px;color:var(--text-secondary);margin-top:8px;">${esc(g.note)}</div>` : ''}
                  <div class="progress-track">
                    <div class="progress-fill ${done ? 'success' : ''}" style="width:${pct}%;${!done && g.color ? `background:${esc(g.color)};` : ''}"></div>
                  </div>
                  <div class="progress-meta">
                    <span>Terkumpul: <strong>${esc(store.formatRp(g.currentAmount))}</strong></span>
                    <span>Target: <strong>${esc(store.formatRp(g.targetAmount))}</strong></span>
                  </div>
                  <div class="btn-row" style="margin-top:12px;">
                    <button class="btn-secondary" style="height:38px;font-size:12.5px;" data-action="open-goal-deposit" data-goal-id="${esc(g.id)}" data-mode="deposit" type="button">Setor Dana</button>
                    <button class="btn-outline-sm" style="height:38px;font-size:12.5px;" data-action="open-goal-modal" data-goal-id="${esc(g.id)}" type="button">Ubah / Hapus</button>
                  </div>
                </div>`;
            }).join('')}
          </div>
        </div>
      </div>`;
  }

  function renderCategoriesView() {
    const list = appState.data.categories.filter(c => c.type === appState.categoryTab);

    return `
      <div class="animate-in">
        <header class="sub-header">
          <button class="icon-btn" data-action="go-view" data-view="dashboard" type="button" aria-label="Kembali">${icon('chevronLeft')}</button>
          <h1>Kategori</h1>
          <div class="sub-header-right"></div>
        </header>

        <div class="page-pad">
          <div class="segmented" style="margin-bottom:14px;">
            <button type="button" class="seg-btn ${appState.categoryTab === 'expense' ? 'active' : ''}" data-action="set-cat-tab" data-tab="expense">Pengeluaran</button>
            <button type="button" class="seg-btn ${appState.categoryTab === 'income' ? 'active' : ''}" data-action="set-cat-tab" data-tab="income">Pemasukan</button>
          </div>

          <button class="btn-primary" style="height:44px;font-size:13.5px;margin-bottom:14px;" data-action="open-category-modal" type="button"><span>Buat Kategori Baru</span></button>

          <div class="cat-grid">
            ${list.map(c => {
              const count = appState.data.transactions.filter(t => t.categoryId === c.id).length;
              return `
                <button class="cat-card" data-action="open-category-modal" data-cat-id="${esc(c.id)}" type="button">
                  <div class="tx-icon-box" style="background:${esc(c.bg)};color:${esc(c.color)};width:40px;height:40px;">
                    ${icon(c.icon)}
                  </div>
                  <div style="min-width:0;text-align:left;">
                    <div class="cat-name">${esc(c.name)}</div>
                    <div class="cat-count">${count} transaksi</div>
                  </div>
                </button>`;
            }).join('')}
          </div>
        </div>
      </div>`;
  }

  function renderRemindersView() {
    const activeCount = appState.data.reminders.filter(r => r.enabled).length;

    return `
      <div class="animate-in">
        <header class="sub-header">
          <button class="icon-btn" data-action="go-view" data-view="dashboard" type="button" aria-label="Kembali">${icon('chevronLeft')}</button>
          <h1>Pengingat Keuangan</h1>
          <div class="sub-header-right"></div>
        </header>

        <div class="page-pad">
          <div class="hero-banner">
            <div class="hero-banner-content">
              <div class="hero-banner-label">Kebiasaan Konsisten</div>
              <div class="hero-banner-value" style="font-size:19px;">${activeCount} Pengingat Aktif</div>
              <div class="hero-banner-sub">Biar tidak ada transaksi kecil yang terlewat setiap hari.</div>
            </div>
            <div class="hero-illustration wiggle-bell" data-action="wiggle-self">${illustrations.reminderBell()}</div>
          </div>

          <div class="btn-row" style="margin-bottom:14px;">
            <button class="btn-primary" style="height:44px;font-size:13px;" data-action="open-reminder-modal" type="button"><span>Tambah Pengingat</span></button>
            <button class="btn-secondary" style="height:44px;font-size:13px;" data-action="test-reminder" type="button"><span>Tes Notifikasi</span></button>
          </div>

          <div class="card-stack">
            ${appState.data.reminders.length === 0 ? `
              <div class="empty-state">
                <div class="empty-title">Belum ada pengingat</div>
                <div class="empty-desc">Tambahkan jadwal pengingat harian agar rutin mencatat keuangan.</div>
              </div>` : appState.data.reminders.map(r => `
              <div class="soft-card">
                <div class="budget-head">
                  <div style="min-width:0;">
                    <div style="font-size:20px;font-weight:800;color:var(--primary);letter-spacing:-0.02em;">${esc(r.time)}</div>
                    <div style="font-size:14px;font-weight:700;margin-top:2px;">${esc(r.title)}</div>
                    <div style="font-size:12px;color:var(--text-secondary);margin-top:2px;">${esc(r.message)}</div>
                  </div>
                  <label class="switch" aria-label="Aktifkan pengingat">
                    <input type="checkbox" data-action="toggle-reminder" data-reminder-id="${esc(r.id)}" ${r.enabled ? 'checked' : ''} />
                    <span class="switch-slider"></span>
                  </label>
                </div>
                <div class="days-row">
                  ${store.DAY_SHORT.map((d, i) => `<span class="day-pill ${(r.days || []).includes(i) ? 'active' : ''}">${d}</span>`).join('')}
                </div>
                <div class="wallet-actions-inline" style="margin-top:10px;">
                  <button class="mini-btn" data-action="open-reminder-modal" data-reminder-id="${esc(r.id)}" type="button">Ubah</button>
                  <button class="mini-btn danger" data-action="delete-reminder" data-reminder-id="${esc(r.id)}" type="button">Hapus</button>
                </div>
              </div>`).join('')}
          </div>
        </div>
      </div>`;
  }

  function renderProfileView() {
    const alerts = getBudgetAlerts().length;
    const totalTx = appState.data.transactions.length;

    return `
      <div class="animate-in">
        <header class="sub-header">
          <div></div>
          <h1>Menu & Profil</h1>
          <div class="sub-header-right"></div>
        </header>

        <div class="page-pad">
          <div class="profile-card">
            <div class="profile-avatar-lg wiggle-gentle" data-action="wiggle-self">${illustrations.avatarWilliam()}</div>
            <div>
              <div class="profile-name">${esc(appState.data.user.fullName)}</div>
              <div class="profile-sub">${esc(appState.data.user.email)}</div>
              <div class="profile-sub" style="margin-top:5px;font-weight:700;">${totalTx} transaksi • ${appState.data.wallets.length} dompet</div>
            </div>
          </div>

          <div class="menu-list">
            <button class="menu-item" data-action="go-view" data-view="budgets" type="button">
              <div class="menu-icon">${icon('target')}</div>
              <div class="menu-text">
                <div class="menu-title">Budgeting (Anggaran)</div>
                <div class="menu-desc">${alerts > 0 ? `${alerts} peringatan anggaran aktif` : 'Atur batas pengeluaran bulanan'}</div>
              </div>
              <span class="menu-chevron">${icon('chevronRight')}</span>
            </button>
            <button class="menu-item" data-action="go-view" data-view="savings" type="button">
              <div class="menu-icon">${icon('piggy')}</div>
              <div class="menu-text">
                <div class="menu-title">Target Tabungan</div>
                <div class="menu-desc">${appState.data.savingsGoals.length} target tabungan berjalan</div>
              </div>
              <span class="menu-chevron">${icon('chevronRight')}</span>
            </button>
            <button class="menu-item" data-action="go-view" data-view="categories" type="button">
              <div class="menu-icon">${icon('grid')}</div>
              <div class="menu-text">
                <div class="menu-title">Manajemen Kategori</div>
                <div class="menu-desc">${appState.data.categories.length} kategori pemasukan & pengeluaran</div>
              </div>
              <span class="menu-chevron">${icon('chevronRight')}</span>
            </button>
            <button class="menu-item" data-action="go-view" data-view="reminders" type="button">
              <div class="menu-icon">${icon('bell')}</div>
              <div class="menu-text">
                <div class="menu-title">Financial Reminder</div>
                <div class="menu-desc">Atur pengingat catat transaksi harian</div>
              </div>
              <span class="menu-chevron">${icon('chevronRight')}</span>
            </button>
            <button class="menu-item" data-action="go-view" data-view="database" type="button">
              <div class="menu-icon">${icon('database')}</div>
              <div class="menu-text">
                <div class="menu-title">Struktur Database</div>
                <div class="menu-desc">Google Sheets (Setup.gs & Code.gs) + SQL</div>
              </div>
              <span class="menu-chevron">${icon('chevronRight')}</span>
            </button>
          </div>

          <div class="section-head"><span class="section-title">Sinkronisasi Google Spreadsheet</span></div>
          <div class="soft-card" style="margin-bottom:14px;">
            <div style="font-size:12px;color:var(--text-secondary);line-height:1.45;">
              Deploy <code>gas/Setup.gs</code> dan <code>gas/Code.gs</code> sebagai Web App, lalu tempel URL <code>/exec</code> di bawah.
            </div>
            <div class="form-group" style="margin-top:10px;">
              <label class="form-label" for="sheetsUrlInput">Web App URL (/exec)</label>
              <input id="sheetsUrlInput" type="url" class="form-input" style="height:42px;font-size:12.5px;" placeholder="https://script.google.com/macros/s/.../exec" value="${esc(appState.sheetsCfg.url)}" />
            </div>
            <div class="form-group" style="margin-top:10px;">
              <label class="form-label" for="sheetsKeyInput">API Key (opsional)</label>
              <input id="sheetsKeyInput" type="password" class="form-input" style="height:42px;font-size:12.5px;" placeholder="Kosongkan jika tidak memakai API Key" value="${esc(appState.sheetsCfg.apiKey)}" />
            </div>
            <label style="display:flex;align-items:center;justify-content:space-between;margin-top:12px;font-size:12.5px;font-weight:600;cursor:pointer;">
              <span>Auto-Sync saat ada perubahan</span>
              <span class="switch">
                <input type="checkbox" id="sheetsAutoSyncToggle" ${appState.sheetsCfg.autoSync ? 'checked' : ''} />
                <span class="switch-slider"></span>
              </span>
            </label>
            ${appState.sheetsCfg.lastSyncedAt ? `<div style="font-size:11px;color:var(--text-muted);margin-top:8px;">Sinkron terakhir: ${esc(appState.sheetsCfg.lastSyncedAt)}</div>` : ''}
            <div class="btn-row" style="margin-top:12px;">
              <button class="btn-secondary" style="height:40px;font-size:12.5px;" data-action="sheets-save-test" type="button">Tes Koneksi</button>
              <button class="btn-primary" style="height:40px;font-size:12.5px;" data-action="sheets-push" type="button">Kirim (Push)</button>
            </div>
            <div style="margin-top:8px;">
              <button class="btn-outline-sm" style="width:100%;height:38px;font-size:12.5px;" data-action="sheets-pull" type="button">Tarik Data dari Sheets (Pull)</button>
            </div>
          </div>

          <div class="section-head"><span class="section-title">Backup & Data Lokal</span></div>
          <div class="btn-row" style="margin-top:0;">
            <button class="btn-secondary" data-action="export-data" type="button"><span>Export JSON</span></button>
            <button class="btn-secondary" data-action="import-data" type="button"><span>Import JSON</span></button>
          </div>
          <div style="margin-top:10px;">
            <button class="btn-danger" data-action="reset-data" type="button"><span>Reset ke Data Contoh</span></button>
          </div>
        </div>
      </div>`;
  }

  function renderDatabaseView() {
    const tables = [
      {
        name: 'users',
        cols: [
          ['id', 'UUID (PK)'],
          ['full_name', 'VARCHAR(120) — William Pratama'],
          ['email', 'VARCHAR(160) UNIQUE'],
          ['password_hash', 'TEXT'],
          ['currency', "VARCHAR(3) DEFAULT 'IDR'"]
        ]
      },
      {
        name: 'wallets',
        cols: [
          ['id', 'UUID (PK)'],
          ['user_id', 'UUID (FK → users.id)'],
          ['name', 'VARCHAR(80) — Tunai, BCA, DANA, GoPay'],
          ['type', "ENUM('cash','bank','ewallet','investment')"],
          ['initial_balance / balance', 'NUMERIC(15,2)']
        ]
      },
      {
        name: 'categories',
        cols: [
          ['id', 'UUID (PK)'],
          ['user_id', 'UUID NULL (FK → users.id)'],
          ['name', 'VARCHAR(80)'],
          ['type', "ENUM('income','expense')"],
          ['icon, color, bg_color', 'VARCHAR']
        ]
      },
      {
        name: 'transactions',
        cols: [
          ['id', 'UUID (PK)'],
          ['user_id', 'UUID (FK → users.id)'],
          ['type', "ENUM('income','expense','transfer')"],
          ['amount / admin_fee', 'NUMERIC(15,2)'],
          ['wallet_id', 'UUID (FK → wallets.id)'],
          ['to_wallet_id', 'UUID NULL (khusus transfer)'],
          ['category_id', 'UUID NULL (FK → categories.id)'],
          ['transaction_date', 'TIMESTAMPTZ'],
          ['note, location, detail', 'TEXT / VARCHAR']
        ]
      },
      {
        name: 'budgets',
        cols: [
          ['id', 'UUID (PK)'],
          ['user_id / category_id', 'UUID (FK)'],
          ['month_year', "CHAR(7) — 'YYYY-MM'"],
          ['limit_amount', 'NUMERIC(15,2)'],
          ['alert_threshold', 'SMALLINT DEFAULT 80']
        ]
      },
      {
        name: 'savings_goals & savings_contributions',
        cols: [
          ['savings_goals.id', 'UUID (PK)'],
          ['name, target_amount, current_amount', 'Target & progres'],
          ['target_date, status', "DATE / ENUM('active','completed')"],
          ['contributions.goal_id', 'UUID (FK → savings_goals.id)'],
          ['contributions.wallet_id', 'UUID (FK → wallets.id)']
        ]
      },
      {
        name: 'reminders',
        cols: [
          ['id', 'UUID (PK)'],
          ['user_id', 'UUID (FK → users.id)'],
          ['title, message', 'VARCHAR'],
          ['remind_time', 'TIME'],
          ['days_of_week', 'SMALLINT[] (0=Min..6=Sab)'],
          ['is_enabled', 'BOOLEAN']
        ]
      }
    ];

    return `
      <div class="animate-in">
        <header class="sub-header">
          <button class="icon-btn" data-action="go-view" data-view="profile" type="button" aria-label="Kembali">${icon('chevronLeft')}</button>
          <h1>Struktur Database</h1>
          <div class="sub-header-right"></div>
        </header>

        <div class="page-pad">
          <div class="soft-card" style="background:var(--primary-softer);border-color:var(--primary-border);margin-bottom:14px;">
            <div style="font-size:13.5px;font-weight:700;color:var(--primary-dark);">File Skema SQL Tersedia</div>
            <div style="font-size:12px;color:var(--text-secondary);margin-top:4px;line-height:1.5;">
              Skema PostgreSQL/Supabase lengkap berada di <code>database/schema.sql</code> dan diagram ERD di <code>docs/DATABASE_STRUCTURE.md</code>.
              Saat ini web app menyimpan data di <code>localStorage</code> dengan struktur identik.
            </div>
          </div>

          ${tables.map(t => `
            <div class="schema-card">
              <div class="schema-table-name">${esc(t.name)}</div>
              <div class="schema-cols">
                ${t.cols.map(([c, desc]) => `<div class="schema-col"><code>${esc(c)}</code><span>${esc(desc)}</span></div>`).join('')}
              </div>
            </div>`).join('')}
        </div>
      </div>`;
  }

  /* ========================================================================
     MODALS
     ======================================================================== */
  function openModal(html) {
    const root = document.getElementById('modalRoot');
    root.innerHTML = `<div class="modal-sheet" role="dialog" aria-modal="true">${html}</div>`;
    root.classList.add('open');
    root.setAttribute('aria-hidden', 'false');
  }

  function closeModal() {
    const root = document.getElementById('modalRoot');
    root.classList.remove('open');
    root.setAttribute('aria-hidden', 'true');
    root.innerHTML = '';
  }

  function openWalletPickerModal() {
    const cur = appState.data.ui.activeWalletId;
    const totalAll = store.computeTotalBalance(appState.data, 'all');
    openModal(`
      <div class="sheet-handle"></div>
      <div class="modal-head">
        <div class="modal-title">Pilih Dompet</div>
        <button class="icon-btn" data-action="close-modal" type="button" aria-label="Tutup">${icon('close')}</button>
      </div>
      <button class="wallet-picker-item ${cur === 'all' ? 'active' : ''}" data-action="select-active-wallet" data-wallet-id="all" type="button">
        <div class="wallet-badge" style="background:var(--primary);">${icon('wallet')}</div>
        <div class="wallet-meta">
          <div class="wallet-name">Semua Dompet</div>
          <div class="wallet-type">Gabungan seluruh saldo</div>
        </div>
        <div class="wallet-amount">${esc(store.formatRp(totalAll))}</div>
      </button>
      ${appState.data.wallets.map(w => `
        <button class="wallet-picker-item ${cur === w.id ? 'active' : ''}" data-action="select-active-wallet" data-wallet-id="${esc(w.id)}" type="button">
          <div class="wallet-badge" style="background:${esc(w.color || '#6464D9')};">${icon(w.icon || 'wallet')}</div>
          <div class="wallet-meta">
            <div class="wallet-name">${esc(w.name)}</div>
            <div class="wallet-type">${esc(walletTypeLabel(w.type))}</div>
          </div>
          <div class="wallet-amount">${esc(store.formatRp(store.computeWalletBalance(appState.data, w.id)))}</div>
        </button>`).join('')}
    `);
  }

  function openWalletModal(walletId) {
    const w = walletId ? getWallet(walletId) : null;
    const selColor = w ? w.color : '#6464D9';
    openModal(`
      <div class="sheet-handle"></div>
      <div class="modal-head">
        <div class="modal-title">${w ? 'Ubah Dompet' : 'Tambah Dompet'}</div>
        <button class="icon-btn" data-action="close-modal" type="button">${icon('close')}</button>
      </div>
      <form id="walletForm" data-wallet-id="${w ? esc(w.id) : ''}">
        <div class="form-group" style="margin-top:6px;">
          <label class="form-label">Nama Dompet</label>
          <input name="name" class="form-input" required placeholder="Misal: Uang Tunai, BCA, DANA, GoPay" value="${w ? esc(w.name) : ''}" />
        </div>
        <div class="form-group">
          <label class="form-label">Jenis</label>
          <select name="type" class="form-select">
            <option value="cash" ${w && w.type === 'cash' ? 'selected' : ''}>Uang Tunai</option>
            <option value="bank" ${w && w.type === 'bank' ? 'selected' : ''}>Rekening Bank</option>
            <option value="ewallet" ${w && w.type === 'ewallet' ? 'selected' : ''}>E-Wallet (DANA / GoPay / OVO)</option>
            <option value="investment" ${w && w.type === 'investment' ? 'selected' : ''}>Investasi</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Nomor / Keterangan (opsional)</label>
          <input name="accountNumber" class="form-input" placeholder="Misal: •••• 1234" value="${w ? esc(w.accountNumber || '') : ''}" />
        </div>
        <div class="form-group">
          <label class="form-label">Saldo Awal</label>
          <div class="input-wrap">
            <span class="amount-prefix">Rp</span>
            <input name="initialBalance" type="number" step="any" class="form-input amount-input" value="${w ? esc(w.initialBalance) : 0}" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Warna Kartu</label>
          <input type="hidden" name="color" id="walletColorInput" value="${esc(selColor)}" />
          <div class="swatch-row">
            ${COLOR_OPTIONS.map(c => `<button type="button" class="color-swatch ${c.color === selColor ? 'active' : ''}" data-pick-color="${c.color}" data-target="walletColorInput" style="background:${c.color};"></button>`).join('')}
          </div>
        </div>
        <div style="margin-top:18px;"><button class="btn-primary" type="submit">Simpan Dompet</button></div>
      </form>
    `);
  }

  function openBudgetModal(budgetId) {
    const b = budgetId ? appState.data.budgets.find(x => x.id === budgetId) : null;
    const expCats = appState.data.categories.filter(c => c.type === 'expense');
    openModal(`
      <div class="sheet-handle"></div>
      <div class="modal-head">
        <div class="modal-title">${b ? 'Ubah Anggaran' : 'Atur Anggaran Bulanan'}</div>
        <button class="icon-btn" data-action="close-modal" type="button">${icon('close')}</button>
      </div>
      <form id="budgetForm" data-budget-id="${b ? esc(b.id) : ''}">
        <div class="form-group" style="margin-top:6px;">
          <label class="form-label">Kategori Pengeluaran</label>
          <select name="categoryId" class="form-select" required>
            ${expCats.map(c => `<option value="${esc(c.id)}" ${b && b.categoryId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Batas Anggaran per Bulan</label>
          <div class="input-wrap">
            <span class="amount-prefix">Rp</span>
            <input name="limitAmount" type="number" min="1000" step="any" required class="form-input amount-input" placeholder="500000" value="${b ? esc(b.limitAmount) : ''}" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Beri peringatan saat pemakaian mencapai (%)</label>
          <input name="alertThreshold" type="number" min="10" max="100" class="form-input" value="${b ? esc(b.alertThreshold || 80) : 80}" />
        </div>
        <label style="display:flex;align-items:center;gap:10px;margin-top:14px;font-size:13px;font-weight:600;cursor:pointer;">
          <input type="checkbox" name="isRecurring" ${!b || b.isRecurring ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--primary);" />
          <span>Berlaku otomatis setiap bulan</span>
        </label>
        <div style="margin-top:18px;"><button class="btn-primary" type="submit">Simpan Anggaran</button></div>
      </form>
    `);
  }

  function openGoalModal(goalId) {
    const g = goalId ? appState.data.savingsGoals.find(x => x.id === goalId) : null;
    const selColor = (g && g.color) || '#6464D9';
    openModal(`
      <div class="sheet-handle"></div>
      <div class="modal-head">
        <div class="modal-title">${g ? 'Ubah Target Tabungan' : 'Tambah Target Tabungan'}</div>
        <button class="icon-btn" data-action="close-modal" type="button">${icon('close')}</button>
      </div>
      <form id="goalForm" data-goal-id="${g ? esc(g.id) : ''}">
        <div class="form-group" style="margin-top:6px;">
          <label class="form-label">Nama Target</label>
          <input name="name" class="form-input" required placeholder="Misal: Dana Darurat, Liburan, Laptop" value="${g ? esc(g.name) : ''}" />
        </div>
        <div class="form-group">
          <label class="form-label">Target Nominal</label>
          <div class="input-wrap">
            <span class="amount-prefix">Rp</span>
            <input name="targetAmount" type="number" min="1000" step="any" required class="form-input amount-input" value="${g ? esc(g.targetAmount) : ''}" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Saldo Terkumpul Saat Ini</label>
          <div class="input-wrap">
            <span class="amount-prefix">Rp</span>
            <input name="currentAmount" type="number" min="0" step="any" class="form-input amount-input" value="${g ? esc(g.currentAmount) : 0}" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Tanggal Target (opsional)</label>
          <input name="targetDate" type="date" class="form-input" value="${g ? esc(g.targetDate || '') : ''}" />
        </div>
        <div class="form-group">
          <label class="form-label">Catatan (opsional)</label>
          <input name="note" class="form-input" placeholder="Motivasi singkat target ini" value="${g ? esc(g.note || '') : ''}" />
        </div>
        <div class="form-group">
          <label class="form-label">Warna Progres</label>
          <input type="hidden" name="color" id="goalColorInput" value="${esc(selColor)}" />
          <div class="swatch-row">
            ${COLOR_OPTIONS.map(c => `<button type="button" class="color-swatch ${c.color === selColor ? 'active' : ''}" data-pick-color="${c.color}" data-target="goalColorInput" style="background:${c.color};"></button>`).join('')}
          </div>
        </div>
        <div style="margin-top:18px;"><button class="btn-primary" type="submit">Simpan Target</button></div>
        ${g ? `<div style="margin-top:10px;"><button type="button" class="btn-danger" data-action="delete-goal" data-goal-id="${esc(g.id)}">Hapus Target</button></div>` : ''}
      </form>
    `);
  }

  function openGoalDepositModal(goalId) {
    const g = appState.data.savingsGoals.find(x => x.id === goalId);
    if (!g) return;
    openModal(`
      <div class="sheet-handle"></div>
      <div class="modal-head">
        <div class="modal-title">Setor ke ${esc(g.name)}</div>
        <button class="icon-btn" data-action="close-modal" type="button">${icon('close')}</button>
      </div>
      <form id="goalDepositForm" data-goal-id="${esc(g.id)}">
        <div class="form-group" style="margin-top:6px;">
          <label class="form-label">Nominal Setoran</label>
          <div class="input-wrap">
            <span class="amount-prefix">Rp</span>
            <input name="amount" type="number" min="1" step="any" required class="form-input amount-input" placeholder="250000" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Sumber Dompet (opsional dicatat)</label>
          <select name="walletId" class="form-select">
            <option value="">Hanya tambah progres tabungan</option>
            ${appState.data.wallets.map(w => `<option value="${esc(w.id)}">Potong dari ${esc(w.name)} (${esc(store.formatRp(store.computeWalletBalance(appState.data, w.id)))})</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Catatan (opsional)</label>
          <input name="note" class="form-input" placeholder="Misal: Nabung mingguan" />
        </div>
        <div style="margin-top:18px;"><button class="btn-primary" type="submit">Simpan Setoran</button></div>
      </form>
    `);
  }

  function openCategoryModal(catId) {
    const c = catId ? getCategory(catId) : null;
    const selType = c ? c.type : appState.categoryTab;
    const selIcon = c ? c.icon : 'tag';
    const selColor = c ? c.color : '#6464D9';
    const selBg = c ? c.bg : '#ECECFD';

    openModal(`
      <div class="sheet-handle"></div>
      <div class="modal-head">
        <div class="modal-title">${c ? 'Ubah Kategori' : 'Buat Kategori Baru'}</div>
        <button class="icon-btn" data-action="close-modal" type="button">${icon('close')}</button>
      </div>
      <form id="catForm" data-cat-id="${c ? esc(c.id) : ''}">
        <div class="form-group" style="margin-top:6px;">
          <label class="form-label">Nama Kategori</label>
          <input name="name" class="form-input" required placeholder="Misal: Kopi, Olahraga, Bonus" value="${c ? esc(c.name) : ''}" />
        </div>
        <div class="form-group">
          <label class="form-label">Tipe Kategori</label>
          <select name="type" class="form-select">
            <option value="expense" ${selType === 'expense' ? 'selected' : ''}>Pengeluaran</option>
            <option value="income" ${selType === 'income' ? 'selected' : ''}>Pemasukan</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Pilih Ikon</label>
          <input type="hidden" name="icon" id="catIconInput" value="${esc(selIcon)}" />
          <div class="picker-grid">
            ${CATEGORY_ICON_OPTIONS.map(ic => `<button type="button" class="picker-item ${ic === selIcon ? 'active' : ''}" data-pick-icon="${ic}">${icon(ic)}</button>`).join('')}
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Pilih Warna</label>
          <input type="hidden" name="color" id="catColorInput" value="${esc(selColor)}" />
          <input type="hidden" name="bg" id="catBgInput" value="${esc(selBg)}" />
          <div class="swatch-row">
            ${COLOR_OPTIONS.map(opt => `<button type="button" class="color-swatch ${opt.color === selColor ? 'active' : ''}" data-pick-color="${opt.color}" data-pick-bg="${opt.bg}" data-target="catColorInput" style="background:${opt.color};"></button>`).join('')}
          </div>
        </div>
        <div style="margin-top:18px;"><button class="btn-primary" type="submit">Simpan Kategori</button></div>
        ${c ? `<div style="margin-top:10px;"><button type="button" class="btn-danger" data-action="delete-category" data-cat-id="${esc(c.id)}">Hapus Kategori</button></div>` : ''}
      </form>
    `);
  }

  function openReminderModal(reminderId) {
    const r = reminderId ? appState.data.reminders.find(x => x.id === reminderId) : null;
    const days = r ? (r.days || [0, 1, 2, 3, 4, 5, 6]) : [0, 1, 2, 3, 4, 5, 6];

    openModal(`
      <div class="sheet-handle"></div>
      <div class="modal-head">
        <div class="modal-title">${r ? 'Ubah Pengingat' : 'Tambah Pengingat'}</div>
        <button class="icon-btn" data-action="close-modal" type="button">${icon('close')}</button>
      </div>
      <form id="reminderForm" data-reminder-id="${r ? esc(r.id) : ''}">
        <div class="form-group" style="margin-top:6px;">
          <label class="form-label">Judul Pengingat</label>
          <input name="title" class="form-input" required placeholder="Misal: Catat Pengeluaran Malam" value="${r ? esc(r.title) : ''}" />
        </div>
        <div class="form-group">
          <label class="form-label">Pesan Pengingat</label>
          <input name="message" class="form-input" required placeholder="Jangan lupa catat transaksi hari ini!" value="${r ? esc(r.message) : 'Halo William, waktunya mencatat transaksi hari ini!'}" />
        </div>
        <div class="form-group">
          <label class="form-label">Jam Pengingat</label>
          <input name="time" type="time" required class="form-input" value="${r ? esc(r.time) : '20:00'}" />
        </div>
        <div class="form-group">
          <label class="form-label">Ulangi pada Hari</label>
          <div class="days-row" id="reminderDaysPicker">
            ${store.DAY_SHORT.map((d, i) => `<button type="button" class="day-toggle ${days.includes(i) ? 'active' : ''}" data-day-idx="${i}">${d}</button>`).join('')}
          </div>
        </div>
        <div style="margin-top:18px;"><button class="btn-primary" type="submit">Simpan Pengingat</button></div>
      </form>
    `);
  }

  /* ========================================================================
     MAIN RENDER & EVENT BINDING
     ======================================================================== */
  function render() {
    const main = document.getElementById('appMain');
    if (!main) return;

    const views = {
      dashboard: renderDashboard,
      transactions: renderTransactionsView,
      'add-tx': renderAddTxView,
      activities: renderActivitiesView,
      wallets: renderWalletsView,
      budgets: renderBudgetsView,
      savings: renderSavingsView,
      categories: renderCategoriesView,
      reminders: renderRemindersView,
      profile: renderProfileView,
      database: renderDatabaseView
    };

    main.innerHTML = (views[appState.view] || renderDashboard)();
    hydrateNav();
    bindViewDynamicHandlers();
  }

  function bindViewDynamicHandlers() {
    const dashSearch = document.getElementById('dashSearchInput');
    if (dashSearch) {
      dashSearch.addEventListener('input', e => {
        appState.search = e.target.value;
        const txs = getFilteredTransactions({ search: appState.search, walletId: appState.data.ui.activeWalletId });
        const box = document.getElementById('dashTxContainer');
        if (box) box.innerHTML = renderTransactionListMarkup(txs, appState.search ? 25 : 6);
      });
    }

    const allSearch = document.getElementById('allSearchInput');
    if (allSearch) {
      allSearch.addEventListener('input', e => {
        appState.search = e.target.value;
        const txs = getFilteredTransactions({
          search: appState.search,
          walletId: appState.data.ui.activeWalletId,
          type: appState.txFilterType
        });
        const box = document.getElementById('allTxContainer');
        if (box) box.innerHTML = renderTransactionListMarkup(txs);
      });
    }

    const periodSel = document.getElementById('activityPeriodSelect');
    if (periodSel) {
      periodSel.addEventListener('change', e => {
        appState.activityPeriod = e.target.value;
        appState.selectedBarIdx = -1;
        render();
      });
    }

    const actWrap = document.getElementById('activityBarWrap');
    if (actWrap) {
      actWrap.addEventListener('click', e => {
        const hit = e.target.closest('[data-bar-index]');
        if (!hit) return;
        appState.selectedBarIdx = Number(hit.getAttribute('data-bar-index'));
        render();
      });
    }

    const dashBarWrap = document.getElementById('dashBarWrap');
    if (dashBarWrap) {
      dashBarWrap.addEventListener('click', e => {
        const hit = e.target.closest('[data-bar-index]');
        if (!hit) return;
        appState.dashboardBarIdx = Number(hit.getAttribute('data-bar-index'));
        const items = buildBarSeries('expense', 'weekly', appState.data.ui.activeWalletId);
        dashBarWrap.innerHTML = renderBarChartSVG(items, appState.dashboardBarIdx);
      });
    }

    const txForm = document.getElementById('txForm');
    if (txForm) txForm.addEventListener('submit', handleTxSubmit);
  }

  function handleTxSubmit(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    const type = appState.txDraftType;
    const amount = Number(fd.get('amount')) || 0;
    const adminFee = type === 'income' ? 0 : (Number(fd.get('adminFee')) || 0);
    const walletId = fd.get('walletId');
    const toWalletId = type === 'transfer' ? fd.get('toWalletId') : null;
    const categoryId = type === 'transfer' ? null : fd.get('categoryId');
    const rawDate = fd.get('date');
    const isoDate = rawDate ? new Date(rawDate).toISOString() : new Date().toISOString();
    const note = (fd.get('note') || '').trim();
    const location = (fd.get('location') || '').trim();
    const detail = (fd.get('detail') || '').trim();

    if (amount <= 0) {
      showToast('Nominal transaksi harus lebih dari Rp 0', 'error');
      return;
    }
    if (type === 'transfer' && walletId === toWalletId) {
      showToast('Dompet asal dan tujuan tidak boleh sama', 'error');
      return;
    }

    if (appState.editingTxId) {
      const idx = appState.data.transactions.findIndex(t => t.id === appState.editingTxId);
      if (idx >= 0) {
        appState.data.transactions[idx] = {
          ...appState.data.transactions[idx],
          type, amount, adminFee, walletId, toWalletId, categoryId, date: isoDate, note, location, detail
        };
      }
      showToast('Transaksi berhasil diperbarui', 'success');
    } else {
      appState.data.transactions.push({
        id: store.uid('tx'),
        type, amount, adminFee, walletId, toWalletId, categoryId, date: isoDate, note, location, detail
      });
      showToast('Transaksi berhasil dicatat!', 'success');
    }

    persist();

    // Cek peringatan anggaran jika pengeluaran
    if (type === 'expense' && categoryId) {
      const prog = store.computeBudgetProgress(appState.data, store.toMonthKey(isoDate))
        .find(b => b.categoryId === categoryId);
      if (prog && prog.status === 'exceeded') {
        setTimeout(() => showToast(`Peringatan: Anggaran ${prog.category.name} sudah melebihi batas (${prog.percent}%)!`, 'error'), 400);
      } else if (prog && prog.status === 'warning') {
        setTimeout(() => showToast(`Hati-hati: Anggaran ${prog.category.name} hampir habis (${prog.percent}%).`, 'warning'), 400);
      }
    }

    appState.editingTxId = null;
    appState.txDraftValues = null;
    navigate(appState.prevView || 'dashboard');
  }

  /* ========================================================================
     GLOBAL EVENT DELEGATION
     ======================================================================== */
  document.addEventListener('click', e => {
    // Bottom nav buttons
    const bnav = e.target.closest('#bottomNav .bnav-item');
    if (bnav) {
      navigate(bnav.getAttribute('data-view'));
      return;
    }

    // Color swatch picker inside modal
    const swatch = e.target.closest('[data-pick-color]');
    if (swatch) {
      const targetId = swatch.getAttribute('data-target');
      const input = document.getElementById(targetId);
      if (input) input.value = swatch.getAttribute('data-pick-color');
      const bg = swatch.getAttribute('data-pick-bg');
      if (bg) {
        const bgIn = document.getElementById('catBgInput');
        if (bgIn) bgIn.value = bg;
      }
      swatch.parentElement.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
      swatch.classList.add('active');
      return;
    }

    // Icon picker inside category modal
    const iconPick = e.target.closest('[data-pick-icon]');
    if (iconPick) {
      const inEl = document.getElementById('catIconInput');
      if (inEl) inEl.value = iconPick.getAttribute('data-pick-icon');
      iconPick.parentElement.querySelectorAll('.picker-item').forEach(p => p.classList.remove('active'));
      iconPick.classList.add('active');
      return;
    }

    // Day toggle inside reminder modal
    const dayBtn = e.target.closest('.day-toggle');
    if (dayBtn) {
      dayBtn.classList.toggle('active');
      return;
    }

    // Close modal when clicking backdrop
    if (e.target.id === 'modalRoot') {
      closeModal();
      return;
    }

    const actEl = e.target.closest('[data-action]');
    if (!actEl) return;
    const action = actEl.getAttribute('data-action');

    switch (action) {
      case 'wiggle-self':
        triggerWiggle(actEl);
        break;
      case 'go-view':
        navigate(actEl.getAttribute('data-view'));
        break;
      case 'go-back':
        navigate(appState.prevView || 'dashboard');
        break;
      case 'go-activity':
        appState.activityType = actEl.getAttribute('data-activity-type') || 'expense';
        appState.selectedBarIdx = -1;
        navigate('activities');
        break;
      case 'open-add-tx':
        navigate('add-tx', { type: actEl.getAttribute('data-tx-type') || 'expense' });
        break;
      case 'edit-tx':
        navigate('add-tx', { txId: actEl.getAttribute('data-tx-id') });
        break;
      case 'delete-tx': {
        const id = actEl.getAttribute('data-tx-id');
        if (confirm('Yakin ingin menghapus transaksi ini?')) {
          appState.data.transactions = appState.data.transactions.filter(t => t.id !== id);
          persist();
          showToast('Transaksi dihapus', 'success');
          navigate(appState.prevView || 'dashboard');
        }
        break;
      }
      case 'set-tx-draft-type':
        captureTxDraft();
        appState.txDraftType = actEl.getAttribute('data-type');
        render();
        break;
      case 'toggle-more-detail':
        captureTxDraft();
        appState.txDraftMoreOpen = !appState.txDraftMoreOpen;
        render();
        break;
      case 'set-tx-filter':
        appState.txFilterType = actEl.getAttribute('data-filter');
        render();
        break;
      case 'set-activity-type':
        appState.activityType = actEl.getAttribute('data-type');
        appState.selectedBarIdx = -1;
        render();
        break;
      case 'open-wallet-picker':
        openWalletPickerModal();
        break;
      case 'select-active-wallet':
        appState.data.ui.activeWalletId = actEl.getAttribute('data-wallet-id');
        appState.dashboardBarIdx = -1;
        appState.selectedBarIdx = -1;
        persist();
        closeModal();
        render();
        break;
      case 'close-modal':
        closeModal();
        break;
      case 'open-wallet-modal':
        openWalletModal(actEl.getAttribute('data-wallet-id'));
        break;
      case 'filter-wallet':
        appState.data.ui.activeWalletId = actEl.getAttribute('data-wallet-id');
        persist();
        navigate('transactions');
        break;
      case 'delete-wallet': {
        const wid = actEl.getAttribute('data-wallet-id');
        const used = appState.data.transactions.some(t => t.walletId === wid || t.toWalletId === wid);
        if (used) {
          showToast('Dompet masih memiliki riwayat transaksi. Hapus/ubah transaksinya dulu.', 'warning');
          break;
        }
        if (confirm('Hapus dompet ini?')) {
          appState.data.wallets = appState.data.wallets.filter(w => w.id !== wid);
          if (appState.data.ui.activeWalletId === wid) appState.data.ui.activeWalletId = 'all';
          persist();
          showToast('Dompet berhasil dihapus', 'success');
          render();
        }
        break;
      }
      case 'shift-month': {
        const delta = Number(actEl.getAttribute('data-delta')) || 0;
        appState.data.ui.activeMonth = store.shiftMonth(appState.data.ui.activeMonth, delta);
        persist();
        render();
        break;
      }
      case 'open-budget-modal':
        openBudgetModal(actEl.getAttribute('data-budget-id'));
        break;
      case 'delete-budget': {
        const bid = actEl.getAttribute('data-budget-id');
        appState.data.budgets = appState.data.budgets.filter(b => b.id !== bid);
        persist();
        showToast('Anggaran dihapus', 'success');
        render();
        break;
      }
      case 'open-goal-modal':
        openGoalModal(actEl.getAttribute('data-goal-id'));
        break;
      case 'open-goal-deposit':
        openGoalDepositModal(actEl.getAttribute('data-goal-id'));
        break;
      case 'delete-goal': {
        const gid = actEl.getAttribute('data-goal-id');
        if (confirm('Hapus target tabungan ini?')) {
          appState.data.savingsGoals = appState.data.savingsGoals.filter(g => g.id !== gid);
          persist();
          closeModal();
          showToast('Target tabungan dihapus', 'success');
          render();
        }
        break;
      }
      case 'set-cat-tab':
        appState.categoryTab = actEl.getAttribute('data-tab');
        render();
        break;
      case 'open-category-modal':
        openCategoryModal(actEl.getAttribute('data-cat-id'));
        break;
      case 'delete-category': {
        const cid = actEl.getAttribute('data-cat-id');
        if (appState.data.categories.length <= 2) {
          showToast('Minimal harus tersisa beberapa kategori.', 'warning');
          break;
        }
        if (confirm('Hapus kategori ini?')) {
          appState.data.categories = appState.data.categories.filter(c => c.id !== cid);
          persist();
          closeModal();
          showToast('Kategori dihapus', 'success');
          render();
        }
        break;
      }
      case 'open-reminder-modal':
        openReminderModal(actEl.getAttribute('data-reminder-id'));
        break;
      case 'delete-reminder': {
        const rid = actEl.getAttribute('data-reminder-id');
        appState.data.reminders = appState.data.reminders.filter(r => r.id !== rid);
        persist();
        showToast('Pengingat dihapus', 'success');
        render();
        break;
      }
      case 'test-reminder':
        playGentlePing();
        showToast('Pengingat Dompetku: Hai William, jangan lupa catat transaksi hari ini!', 'info');
        if ('Notification' in window) {
          if (Notification.permission === 'default') {
            Notification.requestPermission().then(p => {
              if (p === 'granted') notifyBrowser('Dompetku — Pengingat Keuangan', 'Jangan lupa catat transaksi hari ini ya, William!');
            });
          } else {
            notifyBrowser('Dompetku — Pengingat Keuangan', 'Jangan lupa catat transaksi hari ini ya, William!');
          }
        }
        break;
      case 'export-data': {
        const blob = new Blob([JSON.stringify(appState.data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `dompetku-william-backup-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('Backup JSON berhasil diunduh', 'success');
        break;
      }
      case 'import-data': {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'application/json';
        input.onchange = () => {
          const file = input.files && input.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            try {
              const parsed = JSON.parse(String(reader.result));
              if (!parsed.wallets || !parsed.transactions) throw new Error('Format invalid');
              appState.data = parsed;
              persist();
              showToast('Backup berhasil dipulihkan!', 'success');
              render();
            } catch (err) {
              showToast('File JSON tidak valid', 'error');
            }
          };
          reader.readAsText(file);
        };
        input.click();
        break;
      }
      case 'reset-data':
        if (confirm('Kembalikan semua data ke data contoh awal?')) {
          appState.data = store.resetState();
          showToast('Data berhasil direset ke contoh awal', 'success');
          navigate('dashboard');
        }
        break;
      case 'sheets-save-test':
        captureSheetsCfgInputs();
        testGoogleSheets();
        break;
      case 'sheets-push':
        captureSheetsCfgInputs();
        pushToGoogleSheets(false);
        break;
      case 'sheets-pull':
        captureSheetsCfgInputs();
        pullFromGoogleSheets();
        break;
    }
  });

  function captureSheetsCfgInputs() {
    const urlIn = document.getElementById('sheetsUrlInput');
    const keyIn = document.getElementById('sheetsKeyInput');
    const autoIn = document.getElementById('sheetsAutoSyncToggle');
    if (urlIn) appState.sheetsCfg.url = urlIn.value.trim();
    if (keyIn) appState.sheetsCfg.apiKey = keyIn.value.trim();
    if (autoIn) appState.sheetsCfg.autoSync = autoIn.checked;
    saveSheetsCfg(appState.sheetsCfg);
  }

  // Switch toggles (Reminders & Auto-Sync)
  document.addEventListener('change', e => {
    if (e.target.id === 'sheetsAutoSyncToggle') {
      captureSheetsCfgInputs();
      showToast(appState.sheetsCfg.autoSync ? 'Auto-Sync Google Sheets aktif' : 'Auto-Sync dimatikan', 'info');
      return;
    }
    const sw = e.target.closest('[data-action="toggle-reminder"]');
    if (sw) {
      const rid = sw.getAttribute('data-reminder-id');
      const r = appState.data.reminders.find(x => x.id === rid);
      if (r) {
        r.enabled = sw.checked;
        persist();
        showToast(r.enabled ? 'Pengingat diaktifkan' : 'Pengingat dimatikan', 'info');
      }
    }
  });

  // Modal Form Submissions
  document.addEventListener('submit', e => {
    const form = e.target;

    if (form.id === 'walletForm') {
      e.preventDefault();
      const fd = new FormData(form);
      const wid = form.getAttribute('data-wallet-id');
      const payload = {
        name: String(fd.get('name')).trim(),
        type: String(fd.get('type')),
        accountNumber: String(fd.get('accountNumber') || '').trim(),
        initialBalance: Number(fd.get('initialBalance')) || 0,
        color: String(fd.get('color') || '#6464D9'),
        icon: fd.get('type') === 'bank' ? 'bank' : fd.get('type') === 'cash' ? 'cash' : 'smartphone'
      };
      if (wid) {
        const idx = appState.data.wallets.findIndex(w => w.id === wid);
        if (idx >= 0) appState.data.wallets[idx] = { ...appState.data.wallets[idx], ...payload };
        showToast('Dompet diperbarui', 'success');
      } else {
        appState.data.wallets.push({ id: store.uid('w'), ...payload });
        showToast('Dompet baru ditambahkan!', 'success');
      }
      persist();
      closeModal();
      render();
    }

    if (form.id === 'budgetForm') {
      e.preventDefault();
      const fd = new FormData(form);
      const bid = form.getAttribute('data-budget-id');
      const payload = {
        categoryId: String(fd.get('categoryId')),
        monthYear: appState.data.ui.activeMonth,
        limitAmount: Number(fd.get('limitAmount')) || 100000,
        alertThreshold: Number(fd.get('alertThreshold')) || 80,
        isRecurring: form.querySelector('[name="isRecurring"]').checked
      };
      if (bid) {
        const idx = appState.data.budgets.findIndex(b => b.id === bid);
        if (idx >= 0) appState.data.budgets[idx] = { ...appState.data.budgets[idx], ...payload };
      } else {
        const exist = appState.data.budgets.find(b => b.categoryId === payload.categoryId && b.monthYear === payload.monthYear);
        if (exist) Object.assign(exist, payload);
        else appState.data.budgets.push({ id: store.uid('b'), ...payload });
      }
      persist();
      closeModal();
      showToast('Anggaran berhasil disimpan', 'success');
      render();
    }

    if (form.id === 'goalForm') {
      e.preventDefault();
      const fd = new FormData(form);
      const gid = form.getAttribute('data-goal-id');
      const payload = {
        name: String(fd.get('name')).trim(),
        targetAmount: Number(fd.get('targetAmount')) || 100000,
        currentAmount: Number(fd.get('currentAmount')) || 0,
        targetDate: String(fd.get('targetDate') || ''),
        note: String(fd.get('note') || '').trim(),
        color: String(fd.get('color') || '#6464D9')
      };
      if (gid) {
        const idx = appState.data.savingsGoals.findIndex(g => g.id === gid);
        if (idx >= 0) appState.data.savingsGoals[idx] = { ...appState.data.savingsGoals[idx], ...payload };
        showToast('Target tabungan diperbarui', 'success');
      } else {
        appState.data.savingsGoals.push({ id: store.uid('g'), ...payload, status: 'active', contributions: [] });
        showToast('Target tabungan ditambahkan!', 'success');
      }
      persist();
      closeModal();
      render();
    }

    if (form.id === 'goalDepositForm') {
      e.preventDefault();
      const fd = new FormData(form);
      const gid = form.getAttribute('data-goal-id');
      const g = appState.data.savingsGoals.find(x => x.id === gid);
      const amount = Number(fd.get('amount')) || 0;
      const walletId = String(fd.get('walletId') || '');
      const note = String(fd.get('note') || '').trim();
      if (!g || amount <= 0) return;

      g.currentAmount = (Number(g.currentAmount) || 0) + amount;
      g.contributions = g.contributions || [];
      g.contributions.push({ id: store.uid('sc'), walletId: walletId || null, amount, note, date: new Date().toISOString() });

      if (walletId) {
        // Pastikan ada kategori tabungan / gunakan yang pertama bertipe expense
        let saveCat = appState.data.categories.find(c => c.name.toLowerCase().includes('tabung') && c.type === 'expense');
        if (!saveCat) {
          saveCat = { id: store.uid('c'), name: 'Tabungan', type: 'expense', icon: 'piggy', color: '#6464D9', bg: '#ECECFD', isDefault: false };
          appState.data.categories.push(saveCat);
        }
        appState.data.transactions.push({
          id: store.uid('tx'),
          type: 'expense',
          amount,
          adminFee: 0,
          walletId,
          toWalletId: null,
          categoryId: saveCat.id,
          date: new Date().toISOString(),
          note: `Setor tabungan: ${g.name}`,
          detail: note,
          location: ''
        });
      }

      persist();
      closeModal();
      if (g.currentAmount >= g.targetAmount) {
        showToast(`Selamat! Target "${g.name}" telah tercapai`, 'success');
      } else {
        showToast(`Berhasil setor ${store.formatRp(amount)} ke ${g.name}`, 'success');
      }
      render();
    }

    if (form.id === 'catForm') {
      e.preventDefault();
      const fd = new FormData(form);
      const cid = form.getAttribute('data-cat-id');
      const payload = {
        name: String(fd.get('name')).trim(),
        type: String(fd.get('type')),
        icon: String(fd.get('icon') || 'tag'),
        color: String(fd.get('color') || '#6464D9'),
        bg: String(fd.get('bg') || '#ECECFD')
      };
      if (cid) {
        const idx = appState.data.categories.findIndex(c => c.id === cid);
        if (idx >= 0) appState.data.categories[idx] = { ...appState.data.categories[idx], ...payload };
        showToast('Kategori diperbarui', 'success');
      } else {
        appState.data.categories.push({ id: store.uid('c'), ...payload, isDefault: false });
        appState.categoryTab = payload.type;
        showToast('Kategori baru dibuat!', 'success');
      }
      persist();
      closeModal();
      render();
    }

    if (form.id === 'reminderForm') {
      e.preventDefault();
      const fd = new FormData(form);
      const rid = form.getAttribute('data-reminder-id');
      const days = Array.from(form.querySelectorAll('#reminderDaysPicker .day-toggle.active'))
        .map(btn => Number(btn.getAttribute('data-day-idx')));
      const payload = {
        title: String(fd.get('title')).trim(),
        message: String(fd.get('message')).trim(),
        time: String(fd.get('time') || '20:00'),
        days: days.length ? days : [0, 1, 2, 3, 4, 5, 6]
      };
      if (rid) {
        const idx = appState.data.reminders.findIndex(r => r.id === rid);
        if (idx >= 0) appState.data.reminders[idx] = { ...appState.data.reminders[idx], ...payload };
        showToast('Pengingat diperbarui', 'success');
      } else {
        appState.data.reminders.push({ id: store.uid('r'), ...payload, enabled: true, lastTriggeredDate: '' });
        showToast('Pengingat baru ditambahkan!', 'success');
      }
      persist();
      closeModal();
      render();
    }
  });

  // Scheduler Pengingat Keuangan (cek tiap 30 detik selama web app terbuka)
  function checkReminders() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const curTime = hh + ':' + mm;
    const todayKey = now.toISOString().slice(0, 10) + ' ' + curTime;
    const dayIdx = now.getDay();

    let changed = false;
    appState.data.reminders.forEach(r => {
      if (!r.enabled) return;
      if (!(r.days || []).includes(dayIdx)) return;
      if (r.time === curTime && r.lastTriggeredDate !== todayKey) {
        r.lastTriggeredDate = todayKey;
        changed = true;
        playGentlePing();
        showToast(`${r.title}: ${r.message}`, 'info');
        notifyBrowser(r.title, r.message);
      }
    });
    if (changed) persist();
  }

  function captureTxDraft() {
    const form = document.getElementById('txForm');
    if (!form) return;
    const fd = new FormData(form);
    const prev = appState.txDraftValues || {};
    appState.txDraftValues = {
      amount: fd.has('amount') ? String(fd.get('amount')) : prev.amount,
      categoryId: fd.has('categoryId') ? String(fd.get('categoryId')) : prev.categoryId,
      date: fd.has('date') ? String(fd.get('date')) : prev.date,
      note: fd.has('note') ? String(fd.get('note')) : prev.note,
      walletId: fd.has('walletId') ? String(fd.get('walletId')) : prev.walletId,
      toWalletId: fd.has('toWalletId') ? String(fd.get('toWalletId')) : prev.toWalletId,
      adminFee: fd.has('adminFee') ? String(fd.get('adminFee')) : prev.adminFee,
      location: fd.has('location') ? String(fd.get('location')) : prev.location,
      detail: fd.has('detail') ? String(fd.get('detail')) : prev.detail
    };
  }

  // Init
  render();
  setInterval(checkReminders, 30000);
})();
