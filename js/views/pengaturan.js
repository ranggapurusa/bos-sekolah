// JAGABOS — Pengaturan Identitas Sekolah, Saldo Awal & Cadangan Data
window.BOSViews = window.BOSViews || {};

window.BOSViews.pengaturan = (() => {
  const F = window.BOSFormat;

  function render(root) {
    const state = window.BOSStore.getState();
    const s = state.school;
    const ob = state.openingBalances;
    const annualBosp = s.students * s.unitCost;

    root.innerHTML = `
      <div class="title-row">
        <div class="title-left">
          <h1>Pengaturan Sekolah</h1>
          <p class="sub">Identitas satuan pendidikan, penandatangan SPJ, saldo awal SilPA, dan pencadangan data lokal</p>
        </div>
      </div>

      <div class="settings-wrap">
        <!-- Section 1: School Identity & BOSP Allocation -->
        <section class="settings-section">
          <div class="settings-info">
            <h2>Identitas &amp; Alokasi BOSP</h2>
            <p>Data ini muncul di kop Laporan SPJ/BKU dan menjadi acuan perhitungan pagu dana BOSP Reguler tahun berjalan.</p>
            <div class="settings-summary">
              <div>Estimasi BOSP Tahunan: <strong class="num">${F.rp(annualBosp)}</strong></div>
              <div>Per Tahap (50%): <strong class="num">${F.rp(annualBosp / 2)}</strong></div>
              <div>Total dengan SilPA: <strong class="num">${F.rp(annualBosp + ob.bank + ob.tunai)}</strong></div>
            </div>
          </div>

          <form class="settings-panel form-stack" id="settings-school-form">
            <div class="field-row-2">
              <div class="field">
                <label for="st-name">Nama Satuan Pendidikan</label>
                <input class="input" id="st-name" name="name" required value="${F.esc(s.name)}" />
              </div>
              <div class="field">
                <label for="st-npsn">NPSN</label>
                <input class="input mono" id="st-npsn" name="npsn" required value="${F.esc(s.npsn)}" />
              </div>
            </div>
            <div class="field">
              <label for="st-addr">Alamat Sekolah</label>
              <input class="input" id="st-addr" name="address" required value="${F.esc(s.address)}" />
            </div>
            <div class="field-row-2">
              <div class="field">
                <label for="st-students">Jumlah Siswa Penerima (Dapodik)</label>
                <input class="input num" id="st-students" name="students" type="number" min="1" required value="${s.students}" />
              </div>
              <div class="field">
                <label for="st-unit">Satuan Biaya BOSP / Siswa / Tahun (Rp)</label>
                <input class="input num" id="st-unit" name="unitCost" type="number" min="0" step="10000" required value="${s.unitCost}" />
              </div>
            </div>
            <div class="form-actions" style="border-top:0;padding-top:4px">
              <button type="submit" class="btn primary">Simpan Identitas</button>
            </div>
          </form>
        </section>

        <!-- Section 2: Signatories & Opening Balances -->
        <section class="settings-section">
          <div class="settings-info">
            <h2>Penandatangan &amp; Rekening Kas</h2>
            <p>Digunakan pada blok tanda tangan resmi SPJ dan sebagai saldo awal (SilPA tahun lalu) pada perhitungan Buku Kas Umum.</p>
            <div class="settings-summary">
              <div>Bank Giro: <strong>${F.esc(s.bankName)}</strong></div>
              <div>No. Rekening: <strong class="mono">${F.esc(s.bankAccount)}</strong></div>
              <div>Total SilPA Awal: <strong class="num">${F.rp(ob.bank + ob.tunai)}</strong></div>
            </div>
          </div>

          <form class="settings-panel form-stack" id="settings-bank-form">
            <div class="field-row-2">
              <div class="field">
                <label for="st-principal">Kepala Sekolah</label>
                <input class="input" id="st-principal" name="principal" required value="${F.esc(s.principal)}" />
              </div>
              <div class="field">
                <label for="st-principal-nip">NIP Kepala Sekolah</label>
                <input class="input mono" id="st-principal-nip" name="principalNip" value="${F.esc(s.principalNip)}" />
              </div>
            </div>
            <div class="field-row-2">
              <div class="field">
                <label for="st-treasurer">Bendahara BOSP</label>
                <input class="input" id="st-treasurer" name="treasurer" required value="${F.esc(s.treasurer)}" />
              </div>
              <div class="field">
                <label for="st-treasurer-nip">NIP Bendahara</label>
                <input class="input mono" id="st-treasurer-nip" name="treasurerNip" value="${F.esc(s.treasurerNip)}" />
              </div>
            </div>
            <div class="field-row-2">
              <div class="field">
                <label for="st-bank-name">Nama Bank Penyalur BOS</label>
                <input class="input" id="st-bank-name" name="bankName" required value="${F.esc(s.bankName)}" />
              </div>
              <div class="field">
                <label for="st-bank-acc">Nomor Rekening Giro BOS</label>
                <input class="input mono" id="st-bank-acc" name="bankAccount" required value="${F.esc(s.bankAccount)}" />
              </div>
            </div>
            <div class="field-row-2">
              <div class="field">
                <label for="st-ob-bank">Saldo Awal SilPA — Bank (Rp)</label>
                <input class="input num" id="st-ob-bank" name="openingBank" type="number" min="0" required value="${ob.bank}" />
              </div>
              <div class="field">
                <label for="st-ob-tunai">Saldo Awal SilPA — Kas Tunai (Rp)</label>
                <input class="input num" id="st-ob-tunai" name="openingTunai" type="number" min="0" required value="${ob.tunai}" />
              </div>
            </div>
            <div class="form-actions" style="border-top:0;padding-top:4px">
              <button type="submit" class="btn primary">Simpan Rekening &amp; Pejabat</button>
            </div>
          </form>
        </section>

        <!-- Section 3: Backup & Reset -->
        <section class="settings-section">
          <div class="settings-info">
            <h2>Cadangan &amp; Pemulihan Data</h2>
            <p>Seluruh transaksi, hutang piutang, dan pagu RKAS tersimpan otomatis di peramban ini. Unduh cadangan JSON secara berkala untuk arsip sekolah.</p>
          </div>

          <div class="settings-panel form-stack">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
              <div>
                <div class="cell-main">Cadangkan Data JAGABOS (.json)</div>
                <div class="cell-sub">${state.transactions.length} transaksi · ${state.debts.length} hutang/piutang · 8 pos RKAS</div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button type="button" class="btn" id="btn-export-json">Unduh Cadangan</button>
                <label class="btn" style="cursor:pointer">
                  <span>Pulihkan JSON</span>
                  <input type="file" id="input-import-json" accept="application/json" hidden />
                </label>
              </div>
            </div>

            <div style="border-top:1px solid var(--border);padding-top:14px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
              <div>
                <div class="cell-main" style="color:var(--negative)">Kosongkan Seluruh Data TA ${s.fiscalYear}</div>
                <div class="cell-sub">Menghapus seluruh transaksi, hutang/piutang, Berita Acara, dan mengembalikan profil ke SMPN 3 Pasrepan Satu Atap.</div>
              </div>
              <button type="button" class="btn danger" id="btn-reset-demo">Kosongkan Data</button>
            </div>
          </div>
        </section>
      </div>
    `;

    root.querySelector('#settings-school-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const fullName = String(fd.get('name')).trim();
      window.BOSStore.updateSchool({
        name: fullName,
        shortName: fullName.replace(/^SMP Negeri\s+/i, 'SMPN ').replace(/^SD Negeri\s+/i, 'SDN ').slice(0, 24),
        npsn: String(fd.get('npsn')).trim(),
        address: String(fd.get('address')).trim(),
        students: Math.max(1, Number(fd.get('students'))),
        unitCost: Math.max(0, Number(fd.get('unitCost'))),
      });
      window.BOSModals.toast('Identitas sekolah dan acuan BOSP tersimpan.');
    });

    root.querySelector('#settings-bank-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      window.BOSStore.updateSchool(
        {
          principal: String(fd.get('principal')).trim(),
          principalNip: String(fd.get('principalNip')).trim(),
          treasurer: String(fd.get('treasurer')).trim(),
          treasurerNip: String(fd.get('treasurerNip')).trim(),
          bankName: String(fd.get('bankName')).trim(),
          bankAccount: String(fd.get('bankAccount')).trim(),
        },
        {
          bank: Math.max(0, Number(fd.get('openingBank'))),
          tunai: Math.max(0, Number(fd.get('openingTunai'))),
        }
      );
      window.BOSModals.toast('Data rekening, penandatangan, dan SilPA awal diperbarui.');
    });

    root.querySelector('#btn-export-json')?.addEventListener('click', () => {
      const snap = JSON.stringify(window.BOSStore.getState(), null, 2);
      F.downloadFile(`JAGABOS-Backup-${s.npsn}-${s.fiscalYear}.json`, snap, 'application/json;charset=utf-8');
      window.BOSModals.toast('Berkas cadangan JSON berhasil diunduh.');
    });

    root.querySelector('#input-import-json')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          window.BOSStore.importBackup(JSON.parse(String(reader.result)));
          window.BOSModals.toast('Data cadangan JAGABOS berhasil dipulihkan.');
        } catch (err) {
          alert(err.message || 'Gagal membaca berkas JSON.');
        }
      };
      reader.readAsText(file);
    });

    root.querySelector('#btn-reset-demo')?.addEventListener('click', () => {
      if (confirm('Kosongkan seluruh transaksi, hutang/piutang, dan Berita Acara lalu kembalikan ke SMPN 3 Pasrepan Satu Atap?')) {
        window.BOSStore.resetDemoData();
        window.BOSModals.toast('Seluruh data berhasil dikosongkan.');
      }
    });
  }

  return { render };
})();
