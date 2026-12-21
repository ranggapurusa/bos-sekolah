// KasBOS — Modal & Drawer Workflows (Tambah/Edit Transaksi, Hutang/Piutang, Pelunasan, Edit Pagu)
window.BOSModals = (() => {
  const F = window.BOSFormat;
  let lastFocus = null;

  function getEls() {
    return {
      backdrop: document.getElementById('modal-backdrop'),
      title: document.getElementById('modal-title'),
      sub: document.getElementById('modal-sub'),
      body: document.getElementById('modal-body'),
    };
  }

  function open({ title, sub = '', html, onMount }) {
    const { backdrop, title: tEl, sub: sEl, body } = getEls();
    lastFocus = document.activeElement;
    tEl.textContent = title;
    sEl.textContent = sub;
    sEl.hidden = !sub;
    body.innerHTML = html;
    backdrop.hidden = false;
    document.body.style.overflow = 'hidden';
    if (onMount) onMount(body);
    const firstInput = body.querySelector('input, select, textarea, button');
    if (firstInput) firstInput.focus();
  }

  function close() {
    const { backdrop, body } = getEls();
    backdrop.hidden = true;
    body.innerHTML = '';
    document.body.style.overflow = '';
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  function toast(message) {
    const region = document.getElementById('toast-region');
    if (!region) return;
    const node = document.createElement('div');
    node.className = 'toast';
    node.textContent = message;
    region.appendChild(node);
    setTimeout(() => {
      node.style.opacity = '0';
      node.style.transition = 'opacity 180ms ease';
      setTimeout(() => node.remove(), 200);
    }, 3200);
  }

  function init() {
    const { backdrop } = getEls();
    document.getElementById('modal-close')?.addEventListener('click', close);
    backdrop?.addEventListener('click', (e) => {
      if (e.target === backdrop) close();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && backdrop && !backdrop.hidden) close();
    });
  }

  // 1. Add / Edit Transaction Modal (Debit / Kredit)
  function openTransactionModal(existingTx = null, defaultType = 'kredit') {
    const isEdit = Boolean(existingTx);
    const state = window.BOSStore.getState();
    const initialType = existingTx ? existingTx.type : defaultType;
    const compOptions = (type) => window.BOSData.COMPONENTS
      .filter((c) => (type === 'debit' ? true : !c.isIncome))
      .map((c) => `<option value="${c.id}" ${(existingTx?.component || (type === 'debit' ? '00.00' : '06.05')) === c.id ? 'selected' : ''}>${c.code} — ${F.esc(c.name)}</option>`)
      .join('');

    open({
      title: isEdit ? `Edit Transaksi ${existingTx.code}` : 'Catat Transaksi Kas BOS',
      sub: isEdit ? 'Perubahan akan langsung memperbarui Buku Kas Umum dan saldo rekening.' : 'Masukkan transaksi masuk (Debit) atau pengeluaran belanja (Kredit).',
      html: `
        <form class="form-stack" id="tx-form">
          <div class="field">
            <label>Jenis Transaksi</label>
            <div class="type-toggle" role="group" aria-label="Pilih jenis transaksi">
              <button type="button" class="type-option" data-tx-type="debit" aria-pressed="${initialType === 'debit'}">
                <strong>Masuk (Debit)</strong>
                <span>Pencairan BOS, jasa giro, retur, pelunasan piutang</span>
              </button>
              <button type="button" class="type-option" data-tx-type="kredit" aria-pressed="${initialType === 'kredit'}">
                <strong>Keluar (Kredit)</strong>
                <span>Belanja komponen RKAS, honor, daya jasa, bayar hutang</span>
              </button>
            </div>
            <input type="hidden" name="type" value="${initialType}" />
          </div>

          <div class="field-row-2">
            <div class="field">
              <label for="tx-date">Tanggal Transaksi</label>
              <input class="input" id="tx-date" name="date" type="date" required value="${existingTx ? existingTx.date : state.today}" />
            </div>
            <div class="field">
              <label for="tx-code">Nomor Bukti BKU</label>
              <input class="input mono" id="tx-code" name="code" type="text" required value="${F.esc(existingTx ? existingTx.code : window.BOSStore.nextTxCode())}" />
            </div>
          </div>

          <div class="field-row-2">
            <div class="field">
              <label for="tx-account">Akun Kas</label>
              <select class="input" id="tx-account" name="account">
                ${window.BOSData.ACCOUNTS.map((a) => `<option value="${a.id}" ${(existingTx?.account || 'bank') === a.id ? 'selected' : ''}>${F.esc(a.name)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="tx-component">Komponen BOS (Permendikdasmen 8/2026)</label>
              <select class="input" id="tx-component" name="component">
                ${compOptions(initialType)}
              </select>
            </div>
          </div>

          <div id="tx-juknis-hint" class="settings-summary" style="margin-top:-4px;padding:8px 11px;font-size:12px"></div>

          <div class="field">
            <label for="tx-counterparty">Rekanan / Sumber Dana</label>
            <input class="input" id="tx-counterparty" name="counterparty" type="text" required placeholder="Contoh: CV Pustaka Nusantara atau KPPN Bandung I" value="${F.esc(existingTx?.counterparty || '')}" />
          </div>

          <div class="field">
            <label for="tx-desc">Uraian Transaksi</label>
            <input class="input" id="tx-desc" name="description" type="text" required placeholder="Contoh: Pengadaan buku pengayaan literasi perpustakaan" value="${F.esc(existingTx?.description || '')}" />
          </div>

          <div class="field-row-2">
            <div class="field">
              <label for="tx-amount">Nominal (Rp)</label>
              <input class="input num" id="tx-amount" name="amount" type="number" min="1" step="1" required placeholder="0" value="${existingTx ? existingTx.amount : ''}" />
            </div>
            <div class="field">
              <label for="tx-tax">Pajak PPN / PPh (Rp, opsional)</label>
              <input class="input num" id="tx-tax" name="tax" type="number" min="0" step="1" placeholder="0" value="${existingTx ? existingTx.tax : 0}" />
            </div>
          </div>

          <div class="field">
            <label for="tx-notes">Catatan / Nomor SIPLah (opsional)</label>
            <textarea class="input" id="tx-notes" name="notes" rows="2" placeholder="Nomor nota, SP2D, atau keterangan SPJ">${F.esc(existingTx?.notes || '')}</textarea>
          </div>

          <div class="form-actions">
            ${isEdit ? '<button type="button" class="btn danger" id="tx-delete-btn" style="margin-right:auto">Hapus</button>' : ''}
            <button type="button" class="btn" id="tx-cancel-btn">Batal</button>
            <button type="submit" class="btn primary">${isEdit ? 'Simpan Perubahan' : 'Simpan Transaksi'}</button>
          </div>
        </form>
      `,
      onMount(body) {
        const form = body.querySelector('#tx-form');
        const typeInput = form.querySelector('input[name="type"]');
        const compSelect = form.querySelector('#tx-component');
        const amtInput = form.querySelector('#tx-amount');
        const hintBox = form.querySelector('#tx-juknis-hint');

        const updateJuknisHint = () => {
          if (!hintBox) return;
          const comp = window.BOSStore.getComponent(compSelect.value);
          const c = window.BOSStore.getJuknisCompliance();
          const draftAmt = Math.max(0, Number(amtInput?.value || 0));
          const isKredit = typeInput.value === 'kredit';
          let warn = '';
          if (isKredit && c.baseAlloc > 0 && draftAmt > 0) {
            const addedShare = draftAmt / c.baseAlloc;
            if (comp.id === '07.12' && (c.honorShare + addedShare) > c.honorCap) {
              warn = `<div style="color:var(--negative);font-weight:600;margin-top:4px">Peringatan Pasal 42(4): Realisasi Honor akan menjadi ${F.pct(c.honorShare + addedShare, 1)} (melebihi batas ${Math.round(c.honorCap * 100)}%).</div>`;
            } else if (comp.id === '05.08' && (c.sarprasShare + addedShare) > c.sarprasCap) {
              warn = `<div style="color:var(--negative);font-weight:600;margin-top:4px">Peringatan Pasal 42(3): Realisasi Sarpras akan menjadi ${F.pct(c.sarprasShare + addedShare, 1)} (melebihi batas 20%).</div>`;
            }
          }
          hintBox.innerHTML = `<div><strong>Acuan Juknis:</strong> ${F.esc(comp.ruleNote || 'Sesuai Permendikdasmen No. 8 Tahun 2026.')}</div>${warn}`;
        };

        compSelect?.addEventListener('change', updateJuknisHint);
        amtInput?.addEventListener('input', updateJuknisHint);
        updateJuknisHint();

        form.querySelectorAll('[data-tx-type]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const val = btn.dataset.txType;
            typeInput.value = val;
            form.querySelectorAll('[data-tx-type]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.txType === val)));
            compSelect.innerHTML = compOptions(val);
            compSelect.value = val === 'debit' ? '00.00' : '06.05';
            updateJuknisHint();
          });
        });

        body.querySelector('#tx-cancel-btn')?.addEventListener('click', close);
        body.querySelector('#tx-delete-btn')?.addEventListener('click', () => {
          if (confirm(`Hapus transaksi ${existingTx.code} (${F.rp(existingTx.amount)}) dari Buku Kas Umum?`)) {
            window.BOSStore.deleteTransaction(existingTx.id);
            close();
            toast(`Transaksi ${existingTx.code} dihapus.`);
          }
        });

        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(form);
          const payload = {
            type: fd.get('type'),
            date: fd.get('date'),
            code: fd.get('code'),
            account: fd.get('account'),
            component: fd.get('component'),
            counterparty: fd.get('counterparty'),
            description: fd.get('description'),
            amount: Number(fd.get('amount')),
            tax: Number(fd.get('tax') || 0),
            notes: fd.get('notes'),
          };
          if (payload.amount <= 0) return;
          if (isEdit) {
            window.BOSStore.updateTransaction(existingTx.id, payload);
            toast(`Transaksi ${payload.code} diperbarui.`);
          } else {
            const created = window.BOSStore.addTransaction(payload);
            toast(`${created.type === 'debit' ? 'Pemasukan' : 'Pengeluaran'} ${created.code} (${F.rp(created.amount)}) tersimpan.`);
          }
          close();
        });
      },
    });
  }

  // 2. Add New Debt / Receivable Modal
  function openNewDebtModal(defaultKind = 'hutang') {
    const state = window.BOSStore.getState();
    const expenseComponents = window.BOSData.COMPONENTS.filter((c) => !c.isIncome);

    open({
      title: 'Catat Hutang atau Piutang Baru',
      sub: 'Hutang rekanan tercatat sebagai komitmen pagu RKAS hingga dilunasi.',
      html: `
        <form class="form-stack" id="debt-form">
          <div class="field">
            <label>Klasifikasi</label>
            <div class="type-toggle">
              <button type="button" class="type-option" data-debt-kind="hutang" aria-pressed="${defaultKind === 'hutang'}">
                <strong>Hutang Sekolah</strong>
                <span>Tagihan vendor, termin sarpras, faktur belum dibayar</span>
              </button>
              <button type="button" class="type-option" data-debt-kind="piutang" aria-pressed="${defaultKind === 'piutang'}">
                <strong>Piutang / Panjar</strong>
                <span>Uang muka kegiatan guru, klaim retur, restitusi dana</span>
              </button>
            </div>
            <input type="hidden" name="kind" value="${defaultKind}" />
          </div>

          <div class="field-row-2">
            <div class="field">
              <label for="dp-code">Kode Dokumen</label>
              <input class="input mono" id="dp-code" name="code" type="text" required value="${window.BOSStore.nextDebtCode(defaultKind)}" />
            </div>
            <div class="field">
              <label for="dp-component">Komponen BOS Terkait</label>
              <select class="input" id="dp-component" name="component">
                ${expenseComponents.map((c) => `<option value="${c.id}">${c.code} — ${F.esc(c.short)}</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="field-row-2">
            <div class="field">
              <label for="dp-counterparty">Nama Rekanan / Pihak</label>
              <input class="input" id="dp-counterparty" name="counterparty" type="text" required placeholder="Contoh: CV Karya Mandiri Sarpras" />
            </div>
            <div class="field">
              <label for="dp-category">Kategori</label>
              <input class="input" id="dp-category" name="category" type="text" required value="${defaultKind === 'hutang' ? 'Tagihan Rekanan' : 'Panjar Kegiatan'}" />
            </div>
          </div>

          <div class="field">
            <label for="dp-desc">Uraian Kewajiban / Tagihan</label>
            <input class="input" id="dp-desc" name="description" type="text" required placeholder="Contoh: Faktur pengadaan alat praktikum IPA" />
          </div>

          <div class="field-row-2">
            <div class="field">
              <label for="dp-issue">Tanggal Faktur / Panjar</label>
              <input class="input" id="dp-issue" name="issueDate" type="date" required value="${state.today}" />
            </div>
            <div class="field">
              <label for="dp-due">Tanggal Jatuh Tempo</label>
              <input class="input" id="dp-due" name="dueDate" type="date" required value="2026-12-30" />
            </div>
          </div>

          <div class="field-row-2">
            <div class="field">
              <label for="dp-total">Nominal Total (Rp)</label>
              <input class="input num" id="dp-total" name="totalAmount" type="number" min="1" required placeholder="0" />
            </div>
            <div class="field">
              <label for="dp-paid">Sudah Dibayar / Diterima (Rp)</label>
              <input class="input num" id="dp-paid" name="paidAmount" type="number" min="0" value="0" />
            </div>
          </div>

          <div class="field">
            <label for="dp-notes">Catatan Tambahan</label>
            <textarea class="input" id="dp-notes" name="notes" rows="2" placeholder="Nomor invoice, termin, atau dokumen pendukung"></textarea>
          </div>

          <div class="form-actions">
            <button type="button" class="btn" id="dp-cancel-btn">Batal</button>
            <button type="submit" class="btn primary">Simpan Catatan</button>
          </div>
        </form>
      `,
      onMount(body) {
        const form = body.querySelector('#debt-form');
        const kindInput = form.querySelector('input[name="kind"]');
        const codeInput = form.querySelector('#dp-code');
        const catInput = form.querySelector('#dp-category');

        form.querySelectorAll('[data-debt-kind]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const k = btn.dataset.debtKind;
            kindInput.value = k;
            form.querySelectorAll('[data-debt-kind]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.debtKind === k)));
            codeInput.value = window.BOSStore.nextDebtCode(k);
            catInput.value = k === 'hutang' ? 'Tagihan Rekanan' : 'Panjar Kegiatan';
          });
        });

        body.querySelector('#dp-cancel-btn')?.addEventListener('click', close);
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(form);
          const item = window.BOSStore.addDebt({
            kind: fd.get('kind'),
            code: fd.get('code'),
            component: fd.get('component'),
            counterparty: fd.get('counterparty'),
            category: fd.get('category'),
            description: fd.get('description'),
            issueDate: fd.get('issueDate'),
            dueDate: fd.get('dueDate'),
            totalAmount: Number(fd.get('totalAmount')),
            paidAmount: Number(fd.get('paidAmount') || 0),
            notes: fd.get('notes'),
          });
          close();
          toast(`${item.kind === 'hutang' ? 'Hutang' : 'Piutang'} ${item.code} berhasil dicatat.`);
        });
      },
    });
  }

  // 3. Record Debt Payment / Receivable Collection Modal (Auto-syncs with BKU Ledger!)
  function openSettlementModal(debtId) {
    const state = window.BOSStore.getState();
    const debt = state.debts.find((d) => d.id === debtId);
    if (!debt) return;
    const remaining = Math.max(0, debt.totalAmount - debt.paidAmount);
    const isHutang = debt.kind === 'hutang';

    open({
      title: isHutang ? `Bayar Hutang ${debt.code}` : `Terima Pelunasan Piutang ${debt.code}`,
      sub: `${debt.counterparty} · Sisa ${F.rp(remaining)} dari total ${F.rp(debt.totalAmount)}`,
      html: `
        <form class="form-stack" id="settle-form">
          <div class="settings-summary" style="margin-top:0">
            <div><strong>Uraian:</strong> ${F.esc(debt.description)}</div>
            <div><strong>Jatuh Tempo:</strong> ${F.dateLong(debt.dueDate)} · <strong>Sudah diselesaikan:</strong> ${F.rp(debt.paidAmount)}</div>
          </div>

          <div class="field-row-2">
            <div class="field">
              <label for="st-amount">Nominal ${isHutang ? 'Pembayaran' : 'Penerimaan'} (Rp)</label>
              <input class="input num" id="st-amount" name="amount" type="number" min="1" max="${remaining}" required value="${remaining}" />
              <span class="hint">Maksimal sisa tagihan ${F.rp(remaining)}. Dapat dicicil sebagian.</span>
            </div>
            <div class="field">
              <label for="st-date">Tanggal ${isHutang ? 'Bayar' : 'Terima'}</label>
              <input class="input" id="st-date" name="date" type="date" required value="${state.today}" />
            </div>
          </div>

          <div class="field">
            <label for="st-account">Akun Kas ${isHutang ? 'Sumber Dana' : 'Tujuan Setor'}</label>
            <select class="input" id="st-account" name="account">
              ${window.BOSData.ACCOUNTS.map((a) => `<option value="${a.id}">${F.esc(a.name)}</option>`).join('')}
            </select>
          </div>

          <label style="display:flex;align-items:flex-start;gap:9px;font-size:13px;color:var(--navy-900);cursor:pointer">
            <input type="checkbox" name="postToLedger" checked style="margin-top:3px" />
            <span>Catat otomatis sebagai transaksi <strong>${isHutang ? 'Keluar (Kredit)' : 'Masuk (Debit)'}</strong> di Buku Kas Umum (BKU) dan perbarui saldo kas BOS.</span>
          </label>

          <div class="field">
            <label for="st-notes">Catatan Pembayaran (opsional)</label>
            <input class="input" id="st-notes" name="notes" type="text" placeholder="Nomor referensi transfer atau kuitansi" />
          </div>

          <div class="form-actions">
            <button type="button" class="btn" id="st-cancel-btn">Batal</button>
            <button type="submit" class="btn primary">${isHutang ? 'Konfirmasi Pembayaran' : 'Konfirmasi Penerimaan'}</button>
          </div>
        </form>
      `,
      onMount(body) {
        body.querySelector('#st-cancel-btn')?.addEventListener('click', close);
        body.querySelector('#settle-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const res = window.BOSStore.recordDebtPayment(debt.id, {
            amount: Number(fd.get('amount')),
            date: fd.get('date'),
            account: fd.get('account'),
            postToLedger: fd.get('postToLedger') === 'on',
            notes: fd.get('notes'),
          });
          if (res) {
            close();
            toast(`${isHutang ? 'Pembayaran' : 'Penerimaan'} ${F.rp(res.payAmt)} tercatat (${res.txCode}).`);
          }
        });
      },
    });
  }

  // 4. Edit RKAS Budget Allocation Modal
  function openBudgetModal(componentId) {
    const comp = window.BOSStore.getComponent(componentId);
    const current = window.BOSStore.getState().budgets[componentId] || 0;

    open({
      title: `Atur Pagu RKAS — ${comp.code}`,
      sub: `${comp.name} · ${comp.ruleNote}`,
      html: `
        <form class="form-stack" id="budget-form">
          <div class="field">
            <label for="bg-amount">Alokasi Pagu Anggaran TA ${window.BOSStore.getState().school.fiscalYear} (Rp)</label>
            <input class="input num" id="bg-amount" name="amount" type="number" min="0" step="10000" required value="${current}" />
            <span class="hint">Perubahan pagu akan langsung memperbarui rasio serapan di Dashboard dan RKAS.</span>
          </div>
          <div class="form-actions">
            <button type="button" class="btn" id="bg-cancel-btn">Batal</button>
            <button type="submit" class="btn primary">Simpan Pagu</button>
          </div>
        </form>
      `,
      onMount(body) {
        body.querySelector('#bg-cancel-btn')?.addEventListener('click', close);
        body.querySelector('#budget-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const amt = Number(new FormData(e.target).get('amount'));
          window.BOSStore.updateBudget(componentId, amt);
          close();
          toast(`Pagu ${comp.short} diperbarui menjadi ${F.rp(amt)}.`);
        });
      },
    });
  }

  return {
    init,
    open,
    close,
    toast,
    openTransactionModal,
    openNewDebtModal,
    openSettlementModal,
    openBudgetModal,
  };
})();
