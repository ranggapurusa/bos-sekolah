// KasBOS — Halaman Khusus Catat Cepat (/catat) — Ringkas: Jenis, Nominal, Keterangan
window.BOSViews = window.BOSViews || {};

window.BOSViews.catat = (() => {
  const F = window.BOSFormat;
  let activeType = 'kredit'; // 'debit' | 'kredit' | 'hutang' | 'piutang'

  const META = {
    debit: { label: 'Pemasukan', defaultDesc: 'Pemasukan kas', defaultParty: 'Penerimaan BOS', cta: 'Simpan Pemasukan' },
    kredit: { label: 'Pengeluaran', defaultDesc: 'Pengeluaran kas', defaultParty: 'Belanja Operasional', cta: 'Simpan Pengeluaran' },
    hutang: { label: 'Hutang', defaultDesc: 'Hutang rekanan', defaultParty: 'Rekanan / Vendor', cta: 'Simpan Hutang' },
    piutang: { label: 'Piutang', defaultDesc: 'Piutang / panjar', defaultParty: 'Guru / Panitia', cta: 'Simpan Piutang' },
  };

  function addDaysIso(iso, days) {
    const d = new Date(iso + 'T00:00:00');
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }

  function render(root) {
    const state = window.BOSStore.getState();
    const meta = META[activeType];

    // Combined latest 5 entries across BKU transactions & debts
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
    }));
    const combinedRecent = [...recentTx, ...recentDebts]
      .sort((a, b) => b.sortKey.localeCompare(a.sortKey))
      .slice(0, 5);

    root.innerHTML = `
      <div class="title-row">
        <div class="title-left">
          <h1>Catat Cepat</h1>
          <p class="sub">Pilih jenis, masukkan nominal dan keterangan, lalu simpan.</p>
        </div>
        <div class="title-actions">
          <a href="#dashboard" class="btn">Dashboard</a>
        </div>
      </div>

      <div class="catat-layout">
        <section class="panel catat-card" aria-label="Formulir catat cepat">
          <div class="catat-type-grid" role="group" aria-label="Jenis transaksi">
            ${Object.entries(META).map(([key, info]) => `
              <button type="button" class="catat-type-btn" data-catat-type="${key}" aria-pressed="${activeType === key}" style="align-items:center;text-align:center;padding:14px 10px">
                <strong>${info.label}</strong>
              </button>
            `).join('')}
          </div>

          <form class="form-stack" id="catat-page-form" style="margin-top:20px">
            <div class="field">
              <label for="catat-amount">Nominal (Rp)</label>
              <div class="catat-money-wrap">
                <span class="catat-money-prefix">Rp</span>
                <input class="input num catat-amount-input" id="catat-amount" name="amount" type="number" min="1" step="1" required placeholder="0" autofocus />
              </div>
            </div>

            <div class="field">
              <label for="catat-note">Keterangan</label>
              <input class="input" id="catat-note" name="note" type="text" placeholder="Contoh: Beli kertas HVS / bayar listrik" style="height:42px;font-size:14.5px" />
            </div>

            <button type="submit" class="btn primary catat-submit-btn">${meta.cta}</button>
          </form>
        </section>

        <section class="panel section-gap" aria-label="Catatan terbaru">
          <div class="panel-head">
            <div>
              <h2>Catatan Terbaru</h2>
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

    root.querySelectorAll('[data-catat-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeType = btn.dataset.catatType;
        render(root);
        root.querySelector('#catat-amount')?.focus();
      });
    });

    root.querySelector('#catat-page-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const amount = Math.round(Number(fd.get('amount') || 0));
      if (!amount || amount <= 0) {
        root.querySelector('#catat-amount')?.focus();
        return;
      }
      const desc = String(fd.get('note') || '').trim() || meta.defaultDesc;

      if (activeType === 'debit' || activeType === 'kredit') {
        const tx = window.BOSStore.addTransaction({
          date: state.today,
          type: activeType,
          account: 'bank',
          component: activeType === 'debit' ? '00.00' : '06.05',
          counterparty: meta.defaultParty,
          description: desc,
          amount,
          tax: 0,
          notes: 'Dicatat melalui halaman /catat',
        });
        window.BOSModals.toast(`${meta.label} ${tx.code} (${F.rp(amount)}) tersimpan.`);
      } else {
        const item = window.BOSStore.addDebt({
          kind: activeType,
          component: '06.05',
          counterparty: meta.defaultParty,
          category: activeType === 'hutang' ? 'Tagihan Rekanan' : 'Panjar Kegiatan',
          description: desc,
          issueDate: state.today,
          dueDate: addDaysIso(state.today, 14),
          totalAmount: amount,
          paidAmount: 0,
          notes: 'Dicatat melalui halaman /catat',
        });
        window.BOSModals.toast(`${meta.label} ${item.code} (${F.rp(amount)}) tersimpan.`);
      }
    });
  }

  return { render };
})();
