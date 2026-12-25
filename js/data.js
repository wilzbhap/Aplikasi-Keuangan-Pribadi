(function () {
  window.Dompetku = window.Dompetku || {};

  const STORAGE_KEY = 'dompetku_william_v1';

  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  function toMonthKey(date) {
    const d = date instanceof Date ? date : new Date(date);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1);
  }

  function toLocalDateTimeInput(date) {
    const d = date instanceof Date ? date : new Date(date);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
      'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function daysAgoISO(days, hour, minute) {
    const d = new Date();
    d.setDate(d.getDate() - days);
    d.setHours(hour, minute, 0, 0);
    return d.toISOString();
  }

  function createSeedState() {
    const nowMonth = toMonthKey(new Date());
    const nextMonthDate = new Date();
    nextMonthDate.setMonth(nextMonthDate.getMonth() + 3);

    return {
      user: {
        id: 'usr_william',
        fullName: 'William Pratama',
        email: 'william.pratama@dompetku.id',
        currency: 'IDR'
      },
      wallets: [
        { id: 'w_bca', name: 'Rekening BCA', type: 'bank', accountNumber: '•••• 4821', initialBalance: 14500000, color: '#4B7BE5', icon: 'bank' },
        { id: 'w_cash', name: 'Uang Tunai', type: 'cash', accountNumber: 'Dompet fisik', initialBalance: 1250000, color: '#1F9D69', icon: 'cash' },
        { id: 'w_dana', name: 'DANA', type: 'ewallet', accountNumber: '0812 •••• 7890', initialBalance: 850000, color: '#6464D9', icon: 'smartphone' },
        { id: 'w_gopay', name: 'GoPay', type: 'ewallet', accountNumber: '0812 •••• 7890', initialBalance: 600000, color: '#0D9488', icon: 'smartphone' }
      ],
      categories: [
        { id: 'c_food', name: 'Makanan & Minuman', type: 'expense', icon: 'utensils', color: '#6464D9', bg: '#ECECFD', isDefault: true },
        { id: 'c_trans', name: 'Transportasi', type: 'expense', icon: 'car', color: '#4B7BE5', bg: '#E8F0FE', isDefault: true },
        { id: 'c_edu', name: 'Pendidikan', type: 'expense', icon: 'book', color: '#7C4DFF', bg: '#F1EBFF', isDefault: true },
        { id: 'c_fun', name: 'Hiburan', type: 'expense', icon: 'film', color: '#9B51E0', bg: '#F4E8FD', isDefault: true },
        { id: 'c_shop', name: 'Belanja', type: 'expense', icon: 'bag', color: '#E05A6D', bg: '#FDECEF', isDefault: true },
        { id: 'c_bill', name: 'Tagihan', type: 'expense', icon: 'receipt', color: '#E67E22', bg: '#FEF3E7', isDefault: true },
        { id: 'c_health', name: 'Kesehatan', type: 'expense', icon: 'heart', color: '#1F9D69', bg: '#E7F7F0', isDefault: true },
        { id: 'c_salary', name: 'Gaji', type: 'income', icon: 'briefcase', color: '#1F9D69', bg: '#E7F7F0', isDefault: true },
        { id: 'c_freelance', name: 'Freelance', type: 'income', icon: 'laptop', color: '#0D9488', bg: '#E6F7F5', isDefault: true },
        { id: 'c_bonus', name: 'Bonus & Hadiah', type: 'income', icon: 'gift', color: '#6464D9', bg: '#ECECFD', isDefault: true },
        { id: 'c_invest', name: 'Investasi', type: 'income', icon: 'trending', color: '#4B7BE5', bg: '#E8F0FE', isDefault: true }
      ],
      transactions: [
        // Hari ini
        { id: 'tx_1', type: 'expense', amount: 25000, adminFee: 0, walletId: 'w_gopay', toWalletId: null, categoryId: 'c_trans', date: daysAgoISO(0, 12, 15), note: 'GoRide & Parkir kampus', detail: 'Perjalanan pulang pergi', location: 'Jakarta Selatan' },
        { id: 'tx_2', type: 'expense', amount: 85000, adminFee: 0, walletId: 'w_dana', toWalletId: null, categoryId: 'c_food', date: daysAgoISO(0, 11, 30), note: 'Makan siang & Kopi susu', detail: 'Ayam bakar + iced latte', location: 'Kemang' },
        { id: 'tx_3', type: 'expense', amount: 120000, adminFee: 0, walletId: 'w_bca', toWalletId: null, categoryId: 'c_fun', date: daysAgoISO(0, 9, 45), note: 'Tiket Bioskop XXI', detail: 'Nonton bareng teman', location: 'Pondok Indah Mall' },
        // Kemarin
        { id: 'tx_4', type: 'expense', amount: 260000, adminFee: 0, walletId: 'w_bca', toWalletId: null, categoryId: 'c_shop', date: daysAgoISO(1, 16, 20), note: 'Belanja perlengkapan kerja', detail: 'Stand laptop & kabel USB-C', location: 'Tokopedia' },
        { id: 'tx_5', type: 'income', amount: 8500000, adminFee: 0, walletId: 'w_bca', toWalletId: null, categoryId: 'c_salary', date: daysAgoISO(1, 9, 0), note: 'Gaji bulanan', detail: 'Transfer payroll perusahaan', location: '' },
        { id: 'tx_6', type: 'transfer', amount: 300000, adminFee: 0, walletId: 'w_bca', toWalletId: 'w_dana', categoryId: null, date: daysAgoISO(1, 19, 10), note: 'Top up saldo DANA', detail: 'Untuk belanja harian', location: 'm-BCA' },
        // Beberapa hari lalu (supaya bar chart mingguan terlihat cantik)
        { id: 'tx_7', type: 'expense', amount: 165000, adminFee: 0, walletId: 'w_dana', toWalletId: null, categoryId: 'c_food', date: daysAgoISO(2, 19, 5), note: 'Makan malam keluarga', detail: 'Restoran Padang', location: 'Tebet' },
        { id: 'tx_8', type: 'expense', amount: 195000, adminFee: 0, walletId: 'w_bca', toWalletId: null, categoryId: 'c_food', date: daysAgoISO(3, 13, 10), note: 'Belanja bahan masakan', detail: 'Supermarket bulanan', location: 'Superindo' },
        { id: 'tx_9', type: 'expense', amount: 250000, adminFee: 0, walletId: 'w_bca', toWalletId: null, categoryId: 'c_edu', date: daysAgoISO(4, 14, 30), note: 'Kursus online UI/UX', detail: 'Langganan kelas bulanan', location: 'Online' },
        { id: 'tx_10', type: 'income', amount: 1800000, adminFee: 0, walletId: 'w_bca', toWalletId: null, categoryId: 'c_freelance', date: daysAgoISO(4, 10, 0), note: 'Proyek desain landing page', detail: 'Pembayaran klien tahap akhir', location: '' },
        { id: 'tx_11', type: 'expense', amount: 95000, adminFee: 0, walletId: 'w_cash', toWalletId: null, categoryId: 'c_trans', date: daysAgoISO(5, 8, 40), note: 'Isi bensin Pertamax', detail: 'Full tank motor', location: 'SPBU Pertamina' },
        { id: 'tx_12', type: 'expense', amount: 350000, adminFee: 2500, walletId: 'w_bca', toWalletId: null, categoryId: 'c_bill', date: daysAgoISO(6, 20, 0), note: 'Tagihan WiFi & Listrik', detail: 'Pembayaran rutin bulanan', location: 'm-BCA' }
      ],
      budgets: [
        { id: 'b_food', categoryId: 'c_food', monthYear: nowMonth, limitAmount: 500000, alertThreshold: 80, isRecurring: true },
        { id: 'b_trans', categoryId: 'c_trans', monthYear: nowMonth, limitAmount: 300000, alertThreshold: 80, isRecurring: true },
        { id: 'b_fun', categoryId: 'c_fun', monthYear: nowMonth, limitAmount: 250000, alertThreshold: 80, isRecurring: true },
        { id: 'b_shop', categoryId: 'c_shop', monthYear: nowMonth, limitAmount: 400000, alertThreshold: 80, isRecurring: true }
      ],
      savingsGoals: [
        {
          id: 'g_mac',
          name: 'Dana Darurat (6 Bulan)',
          targetAmount: 15000000,
          currentAmount: 8200000,
          targetDate: nextMonthDate.toISOString().slice(0, 10),
          color: '#6464D9',
          note: 'Prioritas keamanan finansial utama.',
          status: 'active',
          contributions: [
            { id: 'sc_1', walletId: 'w_bca', amount: 2000000, note: 'Alokasi gaji', date: daysAgoISO(1, 10, 0) }
          ]
        },
        {
          id: 'g_trip',
          name: 'Liburan ke Bali',
          targetAmount: 6000000,
          currentAmount: 3750000,
          targetDate: '2027-06-20',
          color: '#1F9D69',
          note: 'Tiket pesawat, hotel, dan kuliner.',
          status: 'active',
          contributions: [
            { id: 'sc_2', walletId: 'w_bca', amount: 750000, note: 'Bonus proyek freelance', date: daysAgoISO(4, 11, 0) }
          ]
        },
        {
          id: 'g_hp',
          name: 'Upgrade Smartphone',
          targetAmount: 9000000,
          currentAmount: 2100000,
          targetDate: '2027-10-01',
          color: '#4B7BE5',
          note: 'Target beli tunai tanpa cicilan.',
          status: 'active',
          contributions: []
        }
      ],
      reminders: [
        {
          id: 'r_daily',
          title: 'Catat Pengeluaran Hari Ini',
          message: 'Halo William! Jangan lupa catat semua pemasukan dan pengeluaran hari ini ya.',
          time: '20:30',
          days: [0, 1, 2, 3, 4, 5, 6],
          enabled: true,
          lastTriggeredDate: ''
        },
        {
          id: 'r_weekend',
          title: 'Cek Anggaran Mingguan',
          message: 'Waktunya evaluasi anggaran & progres target tabungan minggu ini.',
          time: '19:00',
          days: [0, 6],
          enabled: true,
          lastTriggeredDate: ''
        }
      ],
      ui: {
        activeWalletId: 'all',
        activeMonth: nowMonth
      }
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.wallets) && Array.isArray(parsed.transactions)) {
          if (!parsed.ui) parsed.ui = { activeWalletId: 'all', activeMonth: toMonthKey(new Date()) };
          if (!parsed.reminders) parsed.reminders = [];
          if (!parsed.budgets) parsed.budgets = [];
          if (!parsed.savingsGoals) parsed.savingsGoals = [];
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Gagal membaca localStorage, memakai data awal.', e);
    }
    const seed = createSeedState();
    saveState(seed);
    return seed;
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('Gagal menyimpan localStorage.', e);
    }
  }

  // Format Helpers
  function formatRp(num, withPrefix) {
    const val = Math.round(Math.abs(Number(num) || 0));
    const formatted = val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    if (withPrefix === false) return formatted;
    return (num < 0 ? '-Rp ' : 'Rp ') + formatted;
  }

  function formatCompact(num) {
    const val = Number(num) || 0;
    if (val >= 1000000) return (val / 1000000).toFixed(val % 1000000 === 0 ? 0 : 1).replace('.', ',') + 'Jt';
    if (val >= 1000) return Math.round(val / 1000) + 'K';
    return String(Math.round(val));
  }

  const MONTH_NAMES = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  const DAY_SHORT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

  function formatMonthLabel(monthKey) {
    const parts = (monthKey || toMonthKey(new Date())).split('-');
    const y = Number(parts[0]);
    const m = Number(parts[1]) - 1;
    return (MONTH_NAMES[m] || '') + ' ' + y;
  }

  function formatDateGroup(iso) {
    const d = new Date(iso);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    const sameDay = (a, b) =>
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate();

    if (sameDay(d, today)) return 'Hari Ini';
    if (sameDay(d, yesterday)) return 'Kemarin';
    return d.getDate() + ' ' + MONTH_NAMES[d.getMonth()] + ' ' + d.getFullYear();
  }

  function formatTime(iso) {
    const d = new Date(iso);
    return pad(d.getHours()) + '.' + pad(d.getMinutes());
  }

  function formatFullDate(iso) {
    const d = new Date(iso);
    return DAY_SHORT[d.getDay()] + ', ' + d.getDate() + ' ' + MONTH_NAMES[d.getMonth()] + ' ' + d.getFullYear();
  }

  function computeWalletBalance(state, walletId) {
    const w = state.wallets.find(x => x.id === walletId);
    if (!w) return 0;
    let bal = Number(w.initialBalance) || 0;
    for (const tx of state.transactions) {
      const amt = Number(tx.amount) || 0;
      const fee = Number(tx.adminFee) || 0;
      if (tx.type === 'income' && tx.walletId === walletId) bal += amt;
      else if (tx.type === 'expense' && tx.walletId === walletId) bal -= (amt + fee);
      else if (tx.type === 'transfer') {
        if (tx.walletId === walletId) bal -= (amt + fee);
        if (tx.toWalletId === walletId) bal += amt;
      }
    }
    return bal;
  }

  function computeTotalBalance(state, activeWalletId) {
    if (activeWalletId && activeWalletId !== 'all') {
      return computeWalletBalance(state, activeWalletId);
    }
    return state.wallets.reduce((sum, w) => sum + computeWalletBalance(state, w.id), 0);
  }

  function computeMonthTotals(state, monthKey, walletFilter) {
    let income = 0;
    let expense = 0;
    for (const tx of state.transactions) {
      if (toMonthKey(tx.date) !== monthKey) continue;
      if (walletFilter && walletFilter !== 'all') {
        if (tx.type === 'income' && tx.walletId !== walletFilter) continue;
        if (tx.type === 'expense' && tx.walletId !== walletFilter) continue;
        if (tx.type === 'transfer') continue;
      }
      if (tx.type === 'income') income += Number(tx.amount) || 0;
      if (tx.type === 'expense') expense += (Number(tx.amount) || 0) + (Number(tx.adminFee) || 0);
    }
    return { income, expense };
  }

  function computeBudgetProgress(state, monthKey) {
    return state.budgets
      .filter(b => b.monthYear === monthKey || b.isRecurring)
      .reduce((unique, b) => {
        // Utamakan budget khusus bulan tersebut dibanding recurring bulan lain
        const idx = unique.findIndex(u => u.categoryId === b.categoryId);
        if (idx === -1) unique.push(b);
        else if (b.monthYear === monthKey) unique[idx] = b;
        return unique;
      }, [])
      .map(b => {
        const cat = state.categories.find(c => c.id === b.categoryId);
        const spent = state.transactions
          .filter(t => t.type === 'expense' && t.categoryId === b.categoryId && toMonthKey(t.date) === monthKey)
          .reduce((s, t) => s + (Number(t.amount) || 0) + (Number(t.adminFee) || 0), 0);
        const limit = Number(b.limitAmount) || 1;
        const pct = Math.round((spent / limit) * 100);
        let status = 'safe';
        if (spent >= limit) status = 'exceeded';
        else if (pct >= (Number(b.alertThreshold) || 80)) status = 'warning';
        return {
          ...b,
          category: cat || { name: 'Kategori', icon: 'tag', color: '#6464D9', bg: '#ECECFD' },
          spent,
          remaining: Math.max(limit - spent, 0),
          overAmount: Math.max(spent - limit, 0),
          percent: pct,
          status
        };
      });
  }

  function shiftMonth(monthKey, delta) {
    const [y, m] = monthKey.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    return toMonthKey(d);
  }

  window.Dompetku.store = {
    uid,
    toMonthKey,
    toLocalDateTimeInput,
    loadState,
    saveState,
    resetState: function () {
      const fresh = createSeedState();
      saveState(fresh);
      return fresh;
    },
    formatRp,
    formatCompact,
    formatMonthLabel,
    formatDateGroup,
    formatTime,
    formatFullDate,
    shiftMonth,
    computeWalletBalance,
    computeTotalBalance,
    computeMonthTotals,
    computeBudgetProgress,
    DAY_SHORT,
    MONTH_NAMES
  };
})();
