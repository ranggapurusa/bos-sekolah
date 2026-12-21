// KasBOS — Halaman Khusus Catat Cepat (/catat) — Ringkas & Fokus: Jenis, Nominal, Keterangan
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
