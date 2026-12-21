// KasBOS — Transaksi Kas (Buku Kas Umum: Masuk Debit & Keluar Kredit)
window.BOSViews = window.BOSViews || {};

window.BOSViews.transaksi = (() => {
  const F = window.BOSFormat;
  const filterState = {
    tab: 'all',       // 'all' | 'debit' | 'kredit'
    account: 'all',   // 'all' | 'bank' | 'tunai'
    component: 'all', // 'all' | component id
    month: 'all',     // 'all' | '01'..'12'
    query: '',
  };

  function setSearchQuery(q) {
    filterState.query = q || '';
  }

  function applyBaseFilters(list) {
    const q = filterState.query.trim().toLowerCase();
    return list.filter((tx) => {
      if (filterState.account !== 'all' && tx.account !== filterState.account) return false;
      if (filterState.component !== 'all' && tx.component !== filterState.component) return false;
      if (filterState.month !== 'all' && tx.date.slice(5, 7) !== filterState.month) return false;
      if (q) {
        const comp = window.BOSStore.getComponent(tx.component);
        const hay = `${tx.code} ${tx.description} ${tx.counterparty} ${comp.name} ${tx.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function render(root) {
    const state = window.BOSStore.getState();
    const ledgerAll = window.BOSStore.getLedgerAll();
    const baseFiltered = applyBaseFilters(ledgerAll);
    const debitCount = baseFiltered.filter((t) => t.type === 'debit').length;
    const kreditCount = baseFiltered.filter((t) => t.type === 'kredit').length;

    const visible = baseFiltered.filter((t) => (filterState.tab === 'all' ? true : t.type === filterState.tab));
    const displayRows = [...visible].reverse(); // newest first while preserving chronological running balance

    const sumDebit = visible.filter((t) => t.type === 'debit').reduce((s, t) => s + t.amount, 0);
    const sumKredit = visible.filter((t) => t.type === 'kredit').reduce((s, t) => s + t.amount, 0);
    const sumNet = sumDebit - sumKredit;
    const hasFilter = filterState.account !== 'all' || filterState.component !== 'all' || filterState.month !== 'all' || filterState.query.trim() !== '';

    root.innerHTML = `
      <div class="title-row">
        <div class="title-left">
          <h1>Transaksi Kas (Debit &amp; Kredit)</h1>
          <p class="sub">Buku Kas Umum (BKU) ${F.esc(state.school.name)} TA ${state.school.fiscalYear} · Saldo awal SilPA <strong>${F.rp(state.openingBalances.bank + state.openingBalances.tunai)}</strong></p>
        </div>
        <div class="title-actions">
          <button type="button" class="btn" id="tx-export-csv">Ekspor CSV</button>
          <button type="button" class="btn" id="tx-new-debit">+ Masuk (Debit)</button>
          <button type="button" class="btn primary" id="tx-new-kredit">+ Keluar (Kredit)</button>
        </div>
      </div>

      <!-- Underline Tabs for Debit / Kredit -->
      <div class="tabs" role="tablist" aria-label="Filter arus transaksi">
        <button type="button" class="tab-btn" role="tab" data-tx-tab="all" aria-selected="${filterState.tab === 'all'}">
          Semua Transaksi <span class="tab-count num">${baseFiltered.length}</span>
        </button>
        <button type="button" class="tab-btn" role="tab" data-tx-tab="debit" aria-selected="${filterState.tab === 'debit'}">
          Masuk (Debit) <span class="tab-count num">${debitCount}</span>
        </button>
        <button type="button" class="tab-btn" role="tab" data-tx-tab="kredit" aria-selected="${filterState.tab === 'kredit'}">
          Keluar (Kredit) <span class="tab-count num">${kreditCount}</span>
        </button>
      </div>

      <!-- Filter Bar -->
      <div class="filters-bar">
        <input type="search" class="input toolbar-ctrl" id="tx-search" style="min-width:240px;flex:1;max-width:320px" placeholder="Cari uraian, bukti BKU, atau rekanan..." value="${F.esc(filterState.query)}" />
        <select class="input toolbar-ctrl" id="tx-filter-account" aria-label="Filter akun kas">
          <option value="all" ${filterState.account === 'all' ? 'selected' : ''}>Semua Akun Kas</option>
          ${window.BOSData.ACCOUNTS.map((a) => `<option value="${a.id}" ${filterState.account === a.id ? 'selected' : ''}>${F.esc(a.name)}</option>`).join('')}
        </select>
        <select class="input toolbar-ctrl" id="tx-filter-comp" aria-label="Filter komponen BOS">
          <option value="all" ${filterState.component === 'all' ? 'selected' : ''}>Semua Komponen BOS</option>
          ${window.BOSData.COMPONENTS.map((c) => `<option value="${c.id}" ${filterState.component === c.id ? 'selected' : ''}>${c.code} — ${F.esc(c.short)}</option>`).join('')}
        </select>
        <select class="input toolbar-ctrl" id="tx-filter-month" aria-label="Filter bulan">
          <option value="all" ${filterState.month === 'all' ? 'selected' : ''}>Semua Bulan</option>
          ${F.MONTHS_LONG.map((m, idx) => {
            const val = String(idx + 1).padStart(2, '0');
            return `<option value="${val}" ${filterState.month === val ? 'selected' : ''}>${m} ${state.school.fiscalYear}</option>`;
          }).join('')}
        </select>
        ${hasFilter ? '<button type="button" class="btn ghost sm" id="tx-reset-filter">Reset filter</button>' : ''}
        <span class="spacer"></span>
        <span class="stamp num">Menampilkan ${displayRows.length} transaksi</span>
      </div>

      <!-- Sand Summary Strip computed from visible filtered rows -->
      <div class="summary-strip" aria-label="Ringkasan transaksi tersaring">
        <div class="summary-cell">
          <div class="summary-label">Jumlah Transaksi</div>
          <div class="summary-val num">${displayRows.length} <span style="font-size:13px;font-weight:400;color:var(--muted)">entri</span></div>
        </div>
        <div class="summary-cell">
          <div class="summary-label">Total Masuk (Debit)</div>
          <div class="summary-val pos num">${sumDebit > 0 ? '+' : ''}${F.rp(sumDebit)}</div>
        </div>
        <div class="summary-cell">
          <div class="summary-label">Total Keluar (Kredit)</div>
          <div class="summary-val num">${F.rp(sumKredit)}</div>
        </div>
        <div class="summary-cell">
          <div class="summary-label">Selisih Bersih (Debit − Kredit)</div>
          <div class="summary-val num ${sumNet > 0 ? 'pos' : ''}">${F.rpSigned(sumNet, true)}</div>
        </div>
      </div>

      <!-- Ledger Table -->
      <section class="panel" aria-label="Daftar Buku Kas Umum">
        ${displayRows.length ? `
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Tanggal &amp; Bukti</th>
                  <th>Uraian &amp; Rekanan</th>
                  <th>Komponen &amp; Akun</th>
                  <th class="n">Debit (Masuk)</th>
                  <th class="n">Kredit (Keluar)</th>
                  <th class="n">Saldo Berjalan</th>
                  <th class="n">Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${displayRows.map((tx) => {
                  const comp = window.BOSStore.getComponent(tx.component);
                  const acc = window.BOSStore.getAccount(tx.account);
                  const isDebit = tx.type === 'debit';
                  return `
                    <tr>
                      <td style="white-space:nowrap">
                        <span class="cell-main">${F.dateShort(tx.date)}</span>
                        <span class="cell-sub mono">${F.esc(tx.code)}</span>
                      </td>
                      <td>
                        <span class="cell-main">${F.esc(tx.description)}</span>
                        <span class="cell-sub">${F.esc(tx.counterparty)}${tx.tax > 0 ? ` · Pajak ${F.rp(tx.tax)}` : ''}</span>
                      </td>
                      <td style="white-space:nowrap">
                        <span class="cell-main">${F.esc(comp.short)}</span>
                        <span class="cell-sub">${F.esc(acc.short)} · <span class="mono">${comp.code}</span></span>
                      </td>
                      <td class="n num ${isDebit ? 'amt-debit' : 'amt-muted'}">
                        ${isDebit ? `+${F.rp(tx.amount)}` : '—'}
                      </td>
                      <td class="n num ${!isDebit ? 'amt-kredit' : 'amt-muted'}">
                        ${!isDebit ? F.rp(tx.amount) : '—'}
                      </td>
                      <td class="n num" style="font-weight:500;color:var(--navy-900)">
                        ${F.rp(tx.runningBalance)}
                      </td>
                      <td class="n">
                        <button type="button" class="text-action" data-edit-tx="${tx.id}">Ubah</button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        ` : `
          <div class="empty-box">
            <div>Tidak ada transaksi yang cocok dengan penyaring saat ini.</div>
            ${hasFilter ? '<button type="button" class="btn sm" id="tx-empty-reset">Tampilkan semua transaksi</button>' : '<button type="button" class="btn primary sm" id="tx-empty-add">+ Catat Transaksi Pertama</button>'}
          </div>
        `}
      </section>
    `;

    // Wire events
    root.querySelectorAll('[data-tx-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        filterState.tab = btn.dataset.txTab;
        render(root);
      });
    });

    const searchInput = root.querySelector('#tx-search');
    searchInput?.addEventListener('input', (e) => {
      filterState.query = e.target.value;
      render(root);
      const nextInput = root.querySelector('#tx-search');
      if (nextInput) {
        nextInput.focus();
        nextInput.setSelectionRange(nextInput.value.length, nextInput.value.length);
      }
    });

    root.querySelector('#tx-filter-account')?.addEventListener('change', (e) => {
      filterState.account = e.target.value;
      render(root);
    });
    root.querySelector('#tx-filter-comp')?.addEventListener('change', (e) => {
      filterState.component = e.target.value;
      render(root);
    });
    root.querySelector('#tx-filter-month')?.addEventListener('change', (e) => {
      filterState.month = e.target.value;
      render(root);
    });

    const resetAll = () => {
      filterState.tab = 'all';
      filterState.account = 'all';
      filterState.component = 'all';
      filterState.month = 'all';
      filterState.query = '';
      render(root);
    };
    root.querySelector('#tx-reset-filter')?.addEventListener('click', resetAll);
    root.querySelector('#tx-empty-reset')?.addEventListener('click', resetAll);
    root.querySelector('#tx-empty-add')?.addEventListener('click', () => window.BOSModals.openTransactionModal());

    root.querySelector('#tx-new-debit')?.addEventListener('click', () => window.BOSModals.openTransactionModal(null, 'debit'));
    root.querySelector('#tx-new-kredit')?.addEventListener('click', () => window.BOSModals.openTransactionModal(null, 'kredit'));

    root.querySelector('#tx-export-csv')?.addEventListener('click', () => {
      const rows = visible.map((t) => [
        t.date,
        t.code,
        t.type === 'debit' ? 'Debit (Masuk)' : 'Kredit (Keluar)',
        window.BOSStore.getAccount(t.account).name,
        `${t.component} ${window.BOSStore.getComponent(t.component).name}`,
        t.counterparty,
        t.description,
        t.type === 'debit' ? t.amount : 0,
        t.type === 'kredit' ? t.amount : 0,
        t.tax || 0,
        t.runningBalance,
      ]);
      F.exportCSV(
        `Transaksi-Kas-BOS-${state.school.fiscalYear}.csv`,
        ['Tanggal', 'No Bukti', 'Jenis', 'Akun Kas', 'Komponen BOS', 'Rekanan/Sumber', 'Uraian', 'Debit (Rp)', 'Kredit (Rp)', 'Pajak (Rp)', 'Saldo Berjalan (Rp)'],
        rows
      );
      window.BOSModals.toast('Daftar transaksi (.csv) berhasil diunduh.');
    });

    root.querySelectorAll('[data-edit-tx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tx = state.transactions.find((t) => t.id === btn.dataset.editTx);
        if (tx) window.BOSModals.openTransactionModal(tx);
      });
    });
  }

  return { render, setSearchQuery };
})();
