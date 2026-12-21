// JAGABOS — Reactive Store with localStorage Persistence & Arithmetic Reconciliation
window.BOSStore = (() => {
  const STORAGE_KEY = 'jagabos_sekolah_v2';
  const listeners = new Set();

  function loadInitial() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.version === 2 && Array.isArray(parsed.transactions)) {
          if (!Array.isArray(parsed.beritaAcara)) parsed.beritaAcara = [];
          if (!Array.isArray(parsed.usulanList)) parsed.usulanList = [];
          const def = window.BOSData.createDefaultState();
          parsed.school = {
            ...def.school,
            ...(parsed.school || {}),
            timBos: { ...def.school.timBos, ...((parsed.school && parsed.school.timBos) || {}) },
          };
          // Otomatis isi satuan biaya resmi Kepmendikdasmen 1/P/2026 jika sebelumnya masih 0
          if (!Number(parsed.school.unitCost)) {
            parsed.school.unitCost = def.school.unitCost;
            parsed.school.unitCostPreset = def.school.unitCostPreset;
          }
          parsed.budgets = { ...def.budgets, ...(parsed.budgets || {}) };
          return parsed;
        }
      }
    } catch (e) {
      console.warn('JAGABOS: gagal memuat localStorage, menggunakan data bawaan.', e);
    }
    const def = window.BOSData.createDefaultState();
    def.beritaAcara = [];
    def.usulanList = [];
    return def;
  }

  let state = loadInitial();

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('JAGABOS: gagal menyimpan ke localStorage.', e);
    }
  }

  function notify() {
    persist();
    verifyIntegrity();
    listeners.forEach((fn) => fn(state));
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function getState() {
    return state;
  }

  function getComponent(id) {
    return window.BOSData.COMPONENTS.find((c) => c.id === id) || window.BOSData.COMPONENTS[window.BOSData.COMPONENTS.length - 1];
  }

  function getAccount(id) {
    return window.BOSData.ACCOUNTS.find((a) => a.id === id) || window.BOSData.ACCOUNTS[0];
  }

  function getDebtStatus(d) {
    const remaining = Math.max(0, d.totalAmount - d.paidAmount);
    if (remaining <= 0) return 'lunas';
    const diff = window.BOSFormat.daysBetween(state.today, d.dueDate);
    if (diff < 0) return 'lewat';
    if (diff <= 7) return 'segera';
    return 'berjalan';
  }

  // Chronologically sorted transactions with exact running balance across all accounts
  function getLedgerAll() {
    const sorted = [...state.transactions].sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return a.code.localeCompare(b.code);
    });
    let running = (state.openingBalances.bank || 0) + (state.openingBalances.tunai || 0);
    return sorted.map((tx) => {
      running += tx.type === 'debit' ? tx.amount : -tx.amount;
      return { ...tx, runningBalance: running };
    });
  }

  function filterByPeriod(transactions, period) {
    if (!period || period === 'all') return transactions;
    if (period === 'tahap1') return transactions.filter((t) => Number(t.date.slice(5, 7)) <= 6);
    if (period === 'tahap2') return transactions.filter((t) => Number(t.date.slice(5, 7)) >= 7);
    if (period === 'bulan') {
      const ym = state.today.slice(0, 7);
      return transactions.filter((t) => t.date.startsWith(ym));
    }
    if (/^\d{4}-\d{2}$/.test(period)) {
      return transactions.filter((t) => t.date.startsWith(period));
    }
    return transactions;
  }

  function getBalances() {
    let bank = state.openingBalances.bank || 0;
    let tunai = state.openingBalances.tunai || 0;
    let totalDebit = 0;
    let totalKredit = 0;
    let totalTax = 0;

    for (const tx of state.transactions) {
      const signed = tx.type === 'debit' ? tx.amount : -tx.amount;
      if (tx.account === 'tunai') tunai += signed;
      else bank += signed;

      if (tx.type === 'debit') totalDebit += tx.amount;
      else totalKredit += tx.amount;
      totalTax += tx.tax || 0;
    }

    const totalCash = bank + tunai;
    const debtSummary = getDebtSummary();
    const netEffective = totalCash + debtSummary.totalPiutangActive - debtSummary.totalHutangActive;
    const openingTotal = (state.openingBalances.bank || 0) + (state.openingBalances.tunai || 0);

    return {
      openingBank: state.openingBalances.bank || 0,
      openingTunai: state.openingBalances.tunai || 0,
      openingTotal,
      bank,
      tunai,
      totalCash,
      totalDebit,
      totalKredit,
      totalTax,
      netFlow: totalDebit - totalKredit,
      netEffective,
    };
  }

  function getPeriodTotals(period = 'all') {
    const list = filterByPeriod(state.transactions, period);
    let debit = 0;
    let kredit = 0;
    let tax = 0;
    let debitCount = 0;
    let kreditCount = 0;
    for (const tx of list) {
      if (tx.type === 'debit') {
        debit += tx.amount;
        debitCount++;
      } else {
        kredit += tx.amount;
        kreditCount++;
      }
      tax += tx.tax || 0;
    }
    return {
      count: list.length,
      debit,
      kredit,
      tax,
      debitCount,
      kreditCount,
      net: debit - kredit,
    };
  }

  function getMonthlyCashflow() {
    const labels = window.BOSFormat.MONTHS_SHORT;
    const debit = Array(12).fill(0);
    const kredit = Array(12).fill(0);
    for (const tx of state.transactions) {
      const m = Number(tx.date.slice(5, 7)) - 1;
      if (m >= 0 && m < 12) {
        if (tx.type === 'debit') debit[m] += tx.amount;
        else kredit[m] += tx.amount;
      }
    }
    const opening = (state.openingBalances.bank || 0) + (state.openingBalances.tunai || 0);
    let run = opening;
    const balance = labels.map((_, i) => {
      run += debit[i] - kredit[i];
      return run;
    });
    return { labels, debit, kredit, balance };
  }

  function getDebtSummary() {
    let totalHutangActive = 0;
    let totalPiutangActive = 0;
    let countHutangActive = 0;
    let countPiutangActive = 0;
    let overdueCount = 0;
    let overdueAmount = 0;
    let soonCount = 0;
    let soonAmount = 0;
    let paidCount = 0;
    let paidTotal = 0;

    // Aging buckets for active debts/receivables
    const aging = {
      notDue: 0,
      soon7: 0,
      over1to7: 0,
      over8plus: 0,
    };

    const enriched = state.debts.map((d) => {
      const remaining = Math.max(0, d.totalAmount - d.paidAmount);
      const status = getDebtStatus(d);
      const diff = window.BOSFormat.daysBetween(state.today, d.dueDate);
      if (status === 'lunas') {
        paidCount++;
        paidTotal += d.totalAmount;
      } else {
        if (d.kind === 'hutang') {
          totalHutangActive += remaining;
          countHutangActive++;
        } else {
          totalPiutangActive += remaining;
          countPiutangActive++;
        }
        if (status === 'lewat') {
          overdueCount++;
          overdueAmount += remaining;
          if (Math.abs(diff) <= 7) aging.over1to7 += remaining;
          else aging.over8plus += remaining;
        } else if (status === 'segera') {
          soonCount++;
          soonAmount += remaining;
          aging.soon7 += remaining;
        } else {
          aging.notDue += remaining;
        }
      }
      return { ...d, remaining, status, diff };
    });

    // Priority sort: overdue first, then due soonest, then paid last
    const priorityOrder = { lewat: 0, segera: 1, berjalan: 2, lunas: 3 };
    enriched.sort((a, b) => {
      if (priorityOrder[a.status] !== priorityOrder[b.status]) {
        return priorityOrder[a.status] - priorityOrder[b.status];
      }
      return a.dueDate.localeCompare(b.dueDate);
    });

    return {
      items: enriched,
      activeItems: enriched.filter((d) => d.status !== 'lunas'),
      totalHutangActive,
      totalPiutangActive,
      countHutangActive,
      countPiutangActive,
      overdueCount,
      overdueAmount,
      soonCount,
      soonAmount,
      paidCount,
      paidTotal,
      aging,
    };
  }

  function getComponentBreakdown(period = 'all') {
    const expenseComponents = window.BOSData.COMPONENTS.filter((c) => !c.isIncome);
    const txs = filterByPeriod(state.transactions, period).filter((t) => t.type === 'kredit');
    const activeDebts = state.debts.filter((d) => d.kind === 'hutang' && d.totalAmount > d.paidAmount);

    let totalPlanned = 0;
    let totalSpent = 0;
    let totalCommitted = 0;

    const rows = expenseComponents.map((comp) => {
      const planned = Number(state.budgets[comp.id] || 0);
      const spent = txs.filter((t) => t.component === comp.id).reduce((s, t) => s + t.amount, 0);
      const committed = activeDebts
        .filter((d) => d.component === comp.id)
        .reduce((s, d) => s + Math.max(0, d.totalAmount - d.paidAmount), 0);
      const remaining = planned - spent - committed;
      const ratio = planned > 0 ? spent / planned : 0;

      totalPlanned += planned;
      totalSpent += spent;
      totalCommitted += committed;

      return {
        ...comp,
        planned,
        spent,
        committed,
        remaining,
        ratio,
      };
    });

    rows.sort((a, b) => b.spent - a.spent);

    return {
      rows,
      totalPlanned,
      totalSpent,
      totalCommitted,
      totalRemaining: totalPlanned - totalSpent - totalCommitted,
      absorptionRatio: totalPlanned > 0 ? totalSpent / totalPlanned : 0,
    };
  }

  // Real-time Juknis Compliance Evaluation (Permendikdasmen No. 8 Tahun 2026)
  function getJuknisCompliance() {
    const s = state.school;
    const L = window.BOSData.JUKNIS_2026.limits;
    const rawStudents = Math.max(0, Number(s.students) || 0);
    const effectiveStudents = (s.isSpecial60 && rawStudents > 0 && rawStudents < L.minStudentsSpecial)
      ? L.minStudentsSpecial
      : rawStudents;
    const pasal26Applied = Boolean(s.isSpecial60 && rawStudents > 0 && rawStudents < L.minStudentsSpecial);
    const annualBosReguler = effectiveStudents * (Number(s.unitCost) || 0);

    const compData = getComponentBreakdown('all');
    const baseAlloc = annualBosReguler > 0 ? annualBosReguler : compData.totalPlanned;
    const denom = baseAlloc > 0 ? baseAlloc : 0;

    const byId = (id) => compData.rows.find((r) => r.id === id) || { planned: 0, spent: 0, committed: 0 };
    const perpus = byId('02.02');
    const sarpras = byId('05.08');
    const honor = byId('07.12');

    const honorCap = s.status === 'swasta' ? L.honorMaxSwasta : L.honorMaxNegeri;
    const perpusShare = denom > 0 ? perpus.spent / denom : 0;
    const perpusPlanShare = denom > 0 ? perpus.planned / denom : 0;
    const sarprasShare = denom > 0 ? sarpras.spent / denom : 0;
    const sarprasPlanShare = denom > 0 ? sarpras.planned / denom : 0;
    const honorShare = denom > 0 ? honor.spent / denom : 0;
    const honorPlanShare = denom > 0 ? honor.planned / denom : 0;

    // Pasal 58(2): Realisasi minimal 50% dana Tahap I untuk syarat salur Tahap II
    const t1 = getPeriodTotals('tahap1');
    const tahap1Base = t1.debit > 0 ? t1.debit : (annualBosReguler > 0 ? annualBosReguler / 2 : 0);
    const tahap1RealisasiRatio = tahap1Base > 0 ? t1.kredit / tahap1Base : 0;

    // Pasal 33(1): Nama rekening harus diawali NPSN
    const npsnClean = (s.npsn || '').trim();
    const accNameClean = (s.bankAccountName || '').trim();
    const rekeningOk = Boolean(npsnClean && accNameClean && accNameClean.startsWith(npsnClean));

    // Pasal 65(2)-(3): Kelengkapan Tim BOS (Kepala Sekolah, Bendahara, Guru, Komite, Wali Murid)
    const tb = s.timBos || {};
    const timComplete = Boolean(s.principal && s.treasurer && tb.guru && tb.komite && tb.waliMurid);

    const issues = [];
    if (denom > 0 && honorShare > honorCap) {
      issues.push({ level: 'neg', text: `Honor Non-ASN melebihi batas ${(honorCap * 100).toFixed(0)}% (Pasal 42 ayat 4)` });
    }
    if (denom > 0 && sarprasShare > L.sarprasMaxShare) {
      issues.push({ level: 'neg', text: 'Pemeliharaan Sarpras melebihi batas 20% (Pasal 42 ayat 3)' });
    }
    if (denom > 0 && compData.totalSpent > 0 && perpusShare < L.perpusMinShare) {
      issues.push({ level: 'warn', text: 'Belanja Perpustakaan/Buku belum mencapai wajib minimal 10% (Pasal 42 ayat 2)' });
    }

    return {
      rawStudents,
      effectiveStudents,
      pasal26Applied,
      annualBosReguler,
      baseAlloc,
      honorCap,
      sarprasCap: L.sarprasMaxShare,
      perpusMin: L.perpusMinShare,
      perpusShare,
      perpusPlanShare,
      sarprasShare,
      sarprasPlanShare,
      honorShare,
      honorPlanShare,
      tahap1Base,
      tahap1Kredit: t1.kredit,
      tahap1RealisasiRatio,
      tahap1Eligible: tahap1Base > 0 && tahap1RealisasiRatio >= L.tahap1MinRealisasi,
      rekeningOk,
      timComplete,
      issues,
    };
  }

  // Generate next sequential BKU / HTG / PTG code
  function nextTxCode() {
    const yr = state.school.fiscalYear;
    const nums = state.transactions
      .map((t) => Number(String(t.code).split('-').pop()))
      .filter((n) => Number.isFinite(n));
    const next = (nums.length ? Math.max(...nums) : 0) + 1;
    return `BKU-${yr}-${String(next).padStart(3, '0')}`;
  }

  function nextDebtCode(kind) {
    const yr = state.school.fiscalYear;
    const prefix = kind === 'piutang' ? 'PTG' : 'HTG';
    const nums = state.debts
      .filter((d) => d.kind === kind)
      .map((d) => Number(String(d.code).split('-').pop()))
      .filter((n) => Number.isFinite(n));
    const next = (nums.length ? Math.max(...nums) : 0) + 1;
    return `${prefix}-${yr}-${String(next).padStart(3, '0')}`;
  }

  // ---------- Mutations ----------
  function addTransaction(payload) {
    const tx = {
      id: 'tx-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      code: payload.code?.trim() || nextTxCode(),
      date: payload.date || state.today,
      type: payload.type === 'debit' ? 'debit' : 'kredit',
      account: payload.account === 'tunai' ? 'tunai' : 'bank',
      component: payload.component || (payload.type === 'debit' ? '00.00' : '06.05'),
      counterparty: payload.counterparty.trim(),
      description: payload.description.trim(),
      amount: Math.max(0, Math.round(Number(payload.amount) || 0)),
      tax: Math.max(0, Math.round(Number(payload.tax) || 0)),
      notes: (payload.notes || '').trim(),
    };
    state.transactions.push(tx);
    notify();
    return tx;
  }

  function updateTransaction(id, payload) {
    const idx = state.transactions.findIndex((t) => t.id === id);
    if (idx === -1) return null;
    state.transactions[idx] = {
      ...state.transactions[idx],
      code: payload.code?.trim() || state.transactions[idx].code,
      date: payload.date || state.transactions[idx].date,
      type: payload.type === 'debit' ? 'debit' : 'kredit',
      account: payload.account === 'tunai' ? 'tunai' : 'bank',
      component: payload.component || state.transactions[idx].component,
      counterparty: payload.counterparty.trim(),
      description: payload.description.trim(),
      amount: Math.max(0, Math.round(Number(payload.amount) || 0)),
      tax: Math.max(0, Math.round(Number(payload.tax) || 0)),
      notes: (payload.notes || '').trim(),
    };
    notify();
    return state.transactions[idx];
  }

  function deleteTransaction(id) {
    const prevLen = state.transactions.length;
    state.transactions = state.transactions.filter((t) => t.id !== id);
    if (state.transactions.length !== prevLen) notify();
  }

  function addDebt(payload) {
    const kind = payload.kind === 'piutang' ? 'piutang' : 'hutang';
    const item = {
      id: 'dp-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      code: payload.code?.trim() || nextDebtCode(kind),
      kind,
      counterparty: payload.counterparty.trim(),
      category: payload.category?.trim() || (kind === 'hutang' ? 'Tagihan Rekanan' : 'Panjar Kegiatan'),
      component: payload.component || '06.05',
      description: payload.description.trim(),
      issueDate: payload.issueDate || state.today,
      dueDate: payload.dueDate || state.today,
      totalAmount: Math.max(0, Math.round(Number(payload.totalAmount) || 0)),
      paidAmount: Math.max(0, Math.round(Number(payload.paidAmount) || 0)),
      notes: (payload.notes || '').trim(),
      payments: [],
    };
    state.debts.push(item);
    notify();
    return item;
  }

  // Record payment/receipt on a debt/receivable AND automatically post to BKU ledger
  function recordDebtPayment(debtId, { amount, date, account, postToLedger = true, notes = '' }) {
    const debt = state.debts.find((d) => d.id === debtId);
    if (!debt) return null;
    const remaining = Math.max(0, debt.totalAmount - debt.paidAmount);
    const payAmt = Math.min(remaining, Math.max(0, Math.round(Number(amount) || 0)));
    if (payAmt <= 0) return null;

    let txCode = 'NON-BKU';
    if (postToLedger) {
      const txType = debt.kind === 'hutang' ? 'kredit' : 'debit';
      const tx = addTransaction({
        date: date || state.today,
        type: txType,
        account: account || 'bank',
        component: debt.kind === 'hutang' ? debt.component : '00.00',
        counterparty: debt.counterparty,
        description: `${debt.kind === 'hutang' ? 'Pembayaran hutang' : 'Penerimaan piutang'} ${debt.code} — ${debt.description}`,
        amount: payAmt,
        tax: 0,
        notes: notes || `Otomatis tercatat dari modul Hutang & Piutang (${debt.code})`,
      });
      txCode = tx.code;
    }

    debt.paidAmount += payAmt;
    debt.payments = debt.payments || [];
    debt.payments.push({
      date: date || state.today,
      amount: payAmt,
      account: account || 'bank',
      txCode,
    });
    notify();
    return { debt, payAmt, txCode };
  }

  function deleteDebt(id) {
    state.debts = state.debts.filter((d) => d.id !== id);
    notify();
  }

  function updateBudget(componentId, amount) {
    state.budgets[componentId] = Math.max(0, Math.round(Number(amount) || 0));
    notify();
  }

  function updateSchool(schoolPatch, openingPatch) {
    state.school = { ...state.school, ...schoolPatch };
    if (openingPatch) {
      state.openingBalances = { ...state.openingBalances, ...openingPatch };
    }
    notify();
  }

  function nextBaCode() {
    const yr = state.school.fiscalYear;
    const list = state.beritaAcara || [];
    const nums = list
      .map((b) => Number(String(b.number || '').split('/')[0]))
      .filter((n) => Number.isFinite(n));
    const next = (nums.length ? Math.max(...nums) : 0) + 1;
    return `${String(next).padStart(3, '0')}/BAST-BOS/${yr}`;
  }

  function addBeritaAcara(payload) {
    state.beritaAcara = state.beritaAcara || [];
    const ba = {
      id: 'ba-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      number: (payload.number || '').trim() || nextBaCode(),
      date: payload.date || state.today,
      location: (payload.location || '').trim() || state.school.address,
      kegiatan: (payload.kegiatan || '').trim(),
      komponen: payload.komponen || '',
      pemintaNama: (payload.pemintaNama || '').trim(),
      pemintaJabatan: (payload.pemintaJabatan || '').trim(),
      pemintaNip: (payload.pemintaNip || '').trim(),
      penerimaNama: (payload.penerimaNama || '').trim(),
      penerimaJabatan: (payload.penerimaJabatan || '').trim(),
      penerimaNip: (payload.penerimaNip || '').trim(),
      penyerahNama: (payload.penyerahNama || '').trim(),
      notes: (payload.notes || '').trim(),
      items: Array.isArray(payload.items) ? payload.items.map((r) => ({ ...r })) : [],
      signedFile: null, // { name, type, size, dataUrl, uploadedAt }
      createdAt: new Date().toISOString(),
    };
    state.beritaAcara.unshift(ba);
    notify();
    return ba;
  }

  function updateBeritaAcara(id, patch) {
    state.beritaAcara = state.beritaAcara || [];
    const idx = state.beritaAcara.findIndex((b) => b.id === id);
    if (idx === -1) return null;
    state.beritaAcara[idx] = { ...state.beritaAcara[idx], ...patch };
    notify();
    return state.beritaAcara[idx];
  }

  function attachBeritaAcaraFile(id, fileObj) {
    return updateBeritaAcara(id, { signedFile: fileObj });
  }

  function removeBeritaAcaraFile(id) {
    return updateBeritaAcara(id, { signedFile: null });
  }

  function deleteBeritaAcara(id) {
    state.beritaAcara = (state.beritaAcara || []).filter((b) => b.id !== id);
    notify();
  }

  function nextUsulanCode() {
    const yr = state.school.fiscalYear;
    const list = state.usulanList || [];
    const nums = list
      .map((u) => Number(String(u.nomor || '').split('/')[0]))
      .filter((n) => Number.isFinite(n));
    const next = (nums.length ? Math.max(...nums) : 0) + 1;
    return `${String(next).padStart(3, '0')}/USL-BOS/${yr}`;
  }

  async function syncUsulanFromCloud() {
    if (!window.BOSSupabase) return { ok: false, error: 'Supabase belum dimuat' };
    try {
      const remoteRows = await window.BOSSupabase.listUsulan();
      state.usulanList = remoteRows;
      persist();
      listeners.forEach((fn) => fn(state));
      return { ok: true, count: remoteRows.length };
    } catch (err) {
      console.warn('JAGABOS: gagal sinkronisasi Supabase:', err);
      return { ok: false, error: err.message || 'Gagal terhubung' };
    }
  }

  function addUsulan(payload) {
    state.usulanList = state.usulanList || [];
    const items = (payload.items || []).filter((r) => (r.name || '').trim() || Number(r.qty) > 0 || Number(r.price) > 0);
    const totalAmount = items.reduce((s, r) => s + Math.round((Number(r.qty) || 0) * (Number(r.price) || 0)), 0);
    const record = {
      id: 'usl-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      nomor: (payload.nomor || '').trim() || nextUsulanCode(),
      status: 'menunggu', // 'menunggu' | 'disetujui' | 'ditolak'
      nama: (payload.nama || '').trim(),
      jabatan: (payload.jabatan || '').trim(),
      penerimaNama: (payload.penerimaNama || '').trim(),
      penerimaJabatan: (payload.penerimaJabatan || '').trim(),
      tanggal: payload.tanggal || state.today,
      dibutuhkan: payload.dibutuhkan || '',
      kegiatan: (payload.kegiatan || '').trim(),
      komponen: payload.komponen || '',
      sumber: payload.sumber || 'BOSP Reguler',
      prioritas: payload.prioritas || 'Rutin',
      urgensi: (payload.urgensi || '').trim(),
      items: items.map((r) => ({ ...r })),
      totalAmount,
      createdAt: new Date().toISOString(),
    };
    state.usulanList.unshift(record);
    notify();
    if (window.BOSSupabase) {
      record._cloudPromise = window.BOSSupabase.insertUsulan(record).catch((err) => {
        console.warn('JAGABOS: gagal kirim usulan ke Supabase:', err);
        throw err;
      });
    }
    return record;
  }

  function updateUsulanStatus(id, status) {
    state.usulanList = state.usulanList || [];
    const idx = state.usulanList.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    state.usulanList[idx] = { ...state.usulanList[idx], status };
    notify();
    window.BOSSupabase?.updateUsulanStatus(id, status).catch((err) => {
      console.warn('JAGABOS: gagal update status usulan di Supabase:', err);
    });
    return state.usulanList[idx];
  }

  function deleteUsulan(id) {
    state.usulanList = (state.usulanList || []).filter((u) => u.id !== id);
    notify();
    window.BOSSupabase?.deleteUsulan(id).catch((err) => {
      console.warn('JAGABOS: gagal hapus usulan di Supabase:', err);
    });
  }

  function resetDemoData() {
    state = window.BOSData.createDefaultState();
    state.beritaAcara = [];
    state.usulanList = [];
    notify();
  }

  function importBackup(jsonObj) {
    if (!jsonObj || !Array.isArray(jsonObj.transactions) || !Array.isArray(jsonObj.debts)) {
      throw new Error('Format berkas cadangan JAGABOS tidak valid.');
    }
    state = { ...window.BOSData.createDefaultState(), ...jsonObj, version: 2 };
    notify();
  }

  // Self-check assertions so every reported total reconciles 100%
  function verifyIntegrity() {
    const b = getBalances();
    const ledger = getLedgerAll();
    const lastRunning = ledger.length ? ledger[ledger.length - 1].runningBalance : b.openingTotal;
    console.assert(
      b.openingTotal + b.totalDebit - b.totalKredit === b.totalCash,
      'JAGABOS assert: opening + debit - kredit must equal totalCash',
      { expected: b.openingTotal + b.totalDebit - b.totalKredit, actual: b.totalCash }
    );
    console.assert(
      lastRunning === b.totalCash,
      'JAGABOS assert: final running balance must equal totalCash',
      { lastRunning, totalCash: b.totalCash }
    );
    const comp = getComponentBreakdown('all');
    const sumCompSpent = comp.rows.reduce((s, r) => s + r.spent, 0);
    console.assert(
      sumCompSpent === b.totalKredit,
      'JAGABOS assert: component spend must sum to totalKredit',
      { sumCompSpent, totalKredit: b.totalKredit }
    );
  }

  verifyIntegrity();

  return {
    subscribe,
    getState,
    getComponent,
    getAccount,
    getDebtStatus,
    getLedgerAll,
    filterByPeriod,
    getBalances,
    getPeriodTotals,
    getMonthlyCashflow,
    getDebtSummary,
    getComponentBreakdown,
    getJuknisCompliance,
    nextTxCode,
    nextDebtCode,
    nextBaCode,
    nextUsulanCode,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    addDebt,
    recordDebtPayment,
    deleteDebt,
    addBeritaAcara,
    updateBeritaAcara,
    attachBeritaAcaraFile,
    removeBeritaAcaraFile,
    deleteBeritaAcara,
    addUsulan,
    syncUsulanFromCloud,
    updateUsulanStatus,
    deleteUsulan,
    updateBudget,
    updateSchool,
    resetDemoData,
    importBackup,
  };
})();
