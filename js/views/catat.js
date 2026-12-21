// KasBOS — Halaman Khusus Catat Cepat (/catat)
window.BOSViews = window.BOSViews || {};

window.BOSViews.catat = (() => {
  const F = window.BOSFormat;
  let activeType = 'kredit'; // 'debit' | 'kredit' | 'hutang' | 'piutang'
  let activeAccount = 'bank';

  const META = {
    debit: { label: 'Pemasukan', sub: 'Masuk ke kas (Debit BKU)', defaultDesc: 'Pemasukan kas cepat', defaultParty: 'Setoran / Penerimaan BOS', cta: 'Catat Pemasukan' },
    kredit: { label: 'Pengeluaran', sub: 'Keluar dari kas (Kredit BKU)', defaultDesc: 'Pengeluaran belanja cepat', defaultParty: 'Belanja Operasional', cta: 'Catat Pengeluaran' },
    hutang: { label: 'Hutang', sub: 'Kewajiban ke rekanan / vendor', defaultDesc: 'Catatan hutang rekanan cepat', defaultParty: 'Rekanan / Vendor', cta: 'Catat Hutang' },
    piutang: { label: 'Piutang', sub: 'Panjar kegiatan / klaim retur', defaultDesc: 'Catatan piutang / panjar cepat', defaultParty: 'Guru / Panitia Kegiatan', cta: 'Catat Piutang' },
  };

  function addDaysIso(iso, days) {
    const d = new Date(iso + 'T00:00:00');
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }

  function render(root) {
    const state = window.BOSStore.getState();
    const bal = window.BOSStore.getBalances();
    const debtSum = window.BOSStore.getDebtSummary();
    const meta = META[activeType];
    const isCash = activeType === 'debit' || activeType === 'kredit';
    const expenseComponents = window.BOSData.COMPONENTS.filter((c) => !c.isIncome);

    // Build combined recent activity feed (latest 6 items across transactions & debts)
    const recentTx = [...state.transactions].slice(-5).reverse().map((t) => ({
      sortKey: t.date + '|' + t.code,
      kind: t.type,
      code: t.code,
      desc: t.description,
      date: t.date,
      amount: t.amount,
      label: t.type === 'debit' ? 'Pemasukan' : 'Pengeluaran',
      pillClass: t.type === 'debit' ? 'pos' : 'navy',
      prefix: t.type === 'debit' ? '+' : F.MINUS,
      href: '#transaksi',
    }));
    const recentDebts = [...state.debts].slice(-4).reverse().map((d) => ({
      sortKey: d.issueDate + '|' + d.code,
      kind: d.kind,
      code: d.code,
      desc: d.description,
      date: d.issueDate,
      amount: d.totalAmount,
      label: d.kind === 'hutang' ? 'Hutang' : 'Piutang',
      pillClass: d.kind === 'hutang' ? 'warn' : '',
      prefix: '',
      href: '#hutang-piutang',
    }));
    const combinedRecent = [...recentTx, ...recentDebts]
      .sort((a, b) => b.sortKey.localeCompare(a.sortKey))
      .slice(0, 6);

    root.innerHTML = `
      <div class="title-row">
        <div class="title-left">
          <h1>Catat Cepat Transaksi</h1>
          <p class="sub">Pilih jenis transaksi, masukkan nominal, lalu simpan · tautan cepat <strong>/catat</strong></p>
        </div>
        <div class="title-actions">
          <a href="#dashboard" class="btn">Kembali ke Dashboard</a>
        </div>
      </div>

      <div class="catat-layout">
        <!-- Compact Live Summary -->
        <div class="summary-strip" style="margin-bottom:16px">
          <div class="summary-cell">
            <div class="summary-label">Saldo Kas BOS</div>
            <div class="summary-val num">${F.rp(bal.totalCash)}</div>
          </div>
          <div class="summary-cell">
            <div class="summary-label">Bank BJB Giro</div>
            <div class="summary-val num">${F.rp(bal.bank)}</div>
          </div>
          <div class="summary-cell">
            <div class="summary-label">Hutang Aktif</div>
            <div class="summary-val num">${F.rp(debtSum.totalHutangActive)}</div>
          </div>
          <div class="summary-cell">
            <div class="summary-label">Piutang Aktif</div>
            <div class="summary-val num">${F.rp(debtSum.totalPiutangActive)}</div>
          </div>
        </div>

        <!-- Main Fast Entry Card -->
        <section class="panel catat-card" aria-label="Formulir catat cepat">
          <div class="catat-type-grid" role="group" aria-label="Pilih jenis catatan">
            ${Object.entries(META).map(([key, info]) => `
              <button type="button" class="catat-type-btn" data-catat-type="${key}" aria-pressed="${activeType === key}">
                <strong>${info.label}</strong>
                <span>${info.sub}</span>
              </button>
            `).join('')}
          </div>

          <form class="form-stack" id="catat-page-form" style="margin-top:18px">
            <div class="field">
              <label for="catat-amount">Nominal (Rp)</label>
              <div class="catat-money-wrap">
                <span class="catat-money-prefix">Rp</span>
                <input class="input num catat-amount-input" id="catat-amount" name="amount" type="number" min="1" step="1" required placeholder="0" autofocus />
              </div>
              <div class="quick-chips" role="group" aria-label="Nominal cepat">
                <button type="button" class="chip-btn" data-add-amt="50000">+50 rb</button>
                <button type="button" class="chip-btn" data-add-amt="100000">+100 rb</button>
                <button type="button" class="chip-btn" data-add-amt="250000">+250 rb</button>
                <button type="button" class="chip-btn" data-add-amt="500000">+500 rb</button>
                <button type="button" class="chip-btn" data-add-amt="1000000">+1 jt</button>
                <button type="button" class="chip-btn" data-clear-amt="1">Reset</button>
              </div>
            </div>

            <div class="field-row-2">
              <div class="field">
                <label for="catat-note">Keterangan Singkat (opsional)</label>
                <input class="input" id="catat-note" name="note" type="text" placeholder="Contoh: Beli kertas HVS / setoran panjar" />
              </div>
              <div class="field">
                <label for="catat-party">Rekanan / Pihak (opsional)</label>
                <input class="input" id="catat-party" name="party" type="text" placeholder="${F.esc(meta.defaultParty)}" />
              </div>
            </div>

            <div class="field-row-2">
              ${isCash ? `
                <div class="field">
                  <label>Akun Kas</label>
                  <div class="segmented" style="width:100%" role="group">
                    <button type="button" style="flex:1" data-catat-acc="bank" aria-pressed="${activeAccount === 'bank'}">Bank BJB Giro</button>
                    <button type="button" style="flex:1" data-catat-acc="tunai" aria-pressed="${activeAccount === 'tunai'}">Kas Tunai</button>
                  </div>
                </div>
              ` : `
                <div class="field">
                  <label for="catat-due">Tanggal Jatuh Tempo</label>
                  <input class="input" id="catat-due" name="dueDate" type="date" value="${addDaysIso(state.today, 14)}" />
                </div>
              `}
              <div class="field">
                <label for="catat-comp">Komponen BOS</label>
                <select class="input" id="catat-comp" name="component">
                  ${activeType === 'debit'
                    ? '<option value="00.00" selected>00.00 — Penerimaan BOS / Setoran</option>'
                    : ''}
                  ${expenseComponents.map((c) => `<option value="${c.id}" ${(activeType !== 'debit' && c.id === '06.05') ? 'selected' : ''}>${c.code} — ${F.esc(c.short)}</option>`).join('')}
                </select>
              </div>
            </div>

            <button type="submit" class="btn primary catat-submit-btn">${meta.cta}</button>
          </form>
        </section>

        <!-- Recent Recorded Entries -->
        <section class="panel section-gap" aria-label="Riwayat catatan terbaru">
          <div class="panel-head">
            <div>
              <h2>Catatan Terbaru</h2>
              <div class="panel-sub">Gabungan transaksi kas BKU dan hutang/piutang terakhir</div>
            </div>
            <div style="display:flex;gap:12px">
              <a href="#transaksi" class="card-link">Transaksi Kas</a>
              <a href="#hutang-piutang" class="card-link">Hutang &amp; Piutang</a>
            </div>
          </div>

          <div class="compact-list">
            ${combinedRecent.map((item) => `
              <div class="compact-row" style="grid-template-columns:minmax(0,1fr) auto">
                <div style="min-width:0">
                  <div class="compact-title">${F.esc(item.desc)}</div>
                  <div class="compact-meta">
                    <span class="pill ${item.pillClass}">${item.label}</span>
                    <span class="mono">${F.esc(item.code)}</span>
                    <span>· ${F.dateShort(item.date)}</span>
                  </div>
                </div>
                <div class="compact-amt num" style="color:${item.kind === 'debit' ? 'var(--positive)' : 'var(--navy-900)'}">
                  ${item.prefix}${F.rp(item.amount)}
                </div>
              </div>
            `).join('')}
          </div>
        </section>
      </div>
    `;

    // Wire events
    root.querySelectorAll('[data-catat-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeType = btn.dataset.catatType;
        render(root);
        root.querySelector('#catat-amount')?.focus();
      });
    });

    root.querySelectorAll('[data-catat-acc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeAccount = btn.dataset.catatAcc;
        root.querySelectorAll('[data-catat-acc]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.catatAcc === activeAccount)));
      });
    });

    const amtInput = root.querySelector('#catat-amount');
    root.querySelectorAll('[data-add-amt]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const cur = Number(amtInput.value || 0);
        amtInput.value = String(cur + Number(chip.dataset.addAmt));
        amtInput.focus();
      });
    });
    root.querySelector('[data-clear-amt]')?.addEventListener('click', () => {
      amtInput.value = '';
      amtInput.focus();
    });

    root.querySelector('#catat-page-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const amount = Math.round(Number(fd.get('amount') || 0));
      if (!amount || amount <= 0) {
        amtInput?.focus();
        return;
      }
      const desc = String(fd.get('note') || '').trim() || meta.defaultDesc;
      const party = String(fd.get('party') || '').trim() || meta.defaultParty;
      const comp = String(fd.get('component') || (activeType === 'debit' ? '00.00' : '06.05'));

      if (activeType === 'debit' || activeType === 'kredit') {
        const tx = window.BOSStore.addTransaction({
          date: state.today,
          type: activeType,
          account: activeAccount,
          component: comp,
          counterparty: party,
          description: desc,
          amount,
          tax: 0,
          notes: 'Dicatat melalui halaman /catat',
        });
        window.BOSModals.toast(`${meta.label} ${tx.code} (${F.rp(amount)}) berhasil dicatat.`);
      } else {
        const item = window.BOSStore.addDebt({
          kind: activeType,
          component: comp,
          counterparty: party,
          category: activeType === 'hutang' ? 'Tagihan Rekanan' : 'Panjar Kegiatan',
          description: desc,
          issueDate: state.today,
          dueDate: String(fd.get('dueDate') || addDaysIso(state.today, 14)),
          totalAmount: amount,
          paidAmount: 0,
          notes: 'Dicatat melalui halaman /catat',
        });
        window.BOSModals.toast(`${meta.label} ${item.code} (${F.rp(amount)}) berhasil dicatat.`);
      }
    });
  }

  return { render };
})();
