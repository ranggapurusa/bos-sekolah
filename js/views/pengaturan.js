// JAGABOS — Pengaturan Identitas Sekolah, Juknis Permendikdasmen 8/2026, Tim BOS & Cadangan Data
window.BOSViews = window.BOSViews || {};

window.BOSViews.pengaturan = (() => {
  const F = window.BOSFormat;

  function render(root) {
    const state = window.BOSStore.getState();
    const s = state.school;
    const tb = s.timBos || { guru: '', komite: '', waliMurid: '' };
    const ob = state.openingBalances;
    const c = window.BOSStore.getJuknisCompliance();
    const J = window.BOSData.JUKNIS_2026;
    const honorCapPct = s.status === 'swasta' ? 40 : 20;
    const presets = J.unitCostPresets || [];
    const matchedPreset = presets.find((p) => p.id === s.unitCostPreset && p.amount === Number(s.unitCost))
      || presets.find((p) => p.amount === Number(s.unitCost));
    const currentPresetId = matchedPreset ? matchedPreset.id : 'custom';
    const presetGroups = Array.from(new Set(presets.map((p) => p.group)));

    root.innerHTML = `
      <div class="title-row">
        <div class="title-left">
          <h1>Pengaturan Sekolah</h1>
          <p class="sub">Identitas satuan pendidikan, acuan Permendikdasmen No. 8 Tahun 2026, Rekening NPSN, Tim BOS, dan cadangan data</p>
        </div>
      </div>

      <div class="settings-wrap">
        <!-- Section 1: School Identity & BOSP Allocation (Pasal 25, 26, 42) -->
        <section class="settings-section">
          <div class="settings-info">
            <h2>Identitas &amp; Alokasi BOS Reguler</h2>
            <p>Digunakan untuk kop SPJ/Usulan serta perhitungan otomatis batas Juknis Permendikdasmen No. 8 Tahun 2026 (Pasal 25, 26, dan 42).</p>
            <div class="settings-summary">
              <div>Status &amp; Batas Honor: <strong>${s.status === 'swasta' ? 'Swasta' : 'Negeri'} (maks. ${honorCapPct}%)</strong></div>
              <div>Satuan Biaya / Murid: <strong class="num">${F.rp(s.unitCost)}</strong></div>
              <div>Murid Dihitung: <strong class="num">${c.effectiveStudents} murid</strong>${c.pasal26Applied ? ` <span style="color:var(--positive)">(Pasal 26: riil ${c.rawStudents})</span>` : ''}</div>
              <div>Estimasi BOS Tahunan: <strong class="num">${F.rp(c.annualBosReguler)}</strong></div>
              <div>Per Tahap (50%): <strong class="num">${F.rp(c.annualBosReguler / 2)}</strong></div>
              <div>Total dengan SilPA: <strong class="num">${F.rp(c.annualBosReguler + ob.bank + ob.tunai)}</strong></div>
            </div>
          </div>

          <form class="settings-panel form-stack" id="settings-school-form">
            <div class="field-row-2">
              <div class="field">
                <label for="st-name">Nama Satuan Pendidikan</label>
                <input class="input" id="st-name" name="name" required value="${F.esc(s.name)}" />
              </div>
              <div class="field">
                <label for="st-npsn">NPSN (Dapodik)</label>
                <input class="input mono" id="st-npsn" name="npsn" placeholder="8 digit NPSN" value="${F.esc(s.npsn)}" />
              </div>
            </div>
            <div class="field">
              <label for="st-addr">Alamat Sekolah</label>
              <input class="input" id="st-addr" name="address" placeholder="Jl. ..., Kec. ..., Kab./Kota ..." value="${F.esc(s.address)}" />
            </div>
            <div class="field">
              <label for="st-status">Status Satuan Pendidikan (Pasal 42 ayat 4)</label>
              <select class="input" id="st-status" name="status">
                <option value="negeri" ${s.status !== 'swasta' ? 'selected' : ''}>Negeri — Batas Honor Maks. 20%</option>
                <option value="swasta" ${s.status === 'swasta' ? 'selected' : ''}>Swasta / Masyarakat — Batas Honor Maks. 40%</option>
              </select>
            </div>
            <div class="field-row-2">
              <div class="field">
                <label for="st-unit-preset">Acuan Satuan Biaya (Kepmendikdasmen 1/P/2026)</label>
                <select class="input" id="st-unit-preset" name="unitCostPreset">
                  ${presetGroups.map((grp) => `
                    <optgroup label="${F.esc(grp)}">
                      ${presets.filter((p) => p.group === grp).map((p) => `
                        <option value="${p.id}" ${currentPresetId === p.id ? 'selected' : ''}>${F.esc(p.label)}</option>
                      `).join('')}
                    </optgroup>
                  `).join('')}
                  <option value="custom" ${currentPresetId === 'custom' ? 'selected' : ''}>Sesuaikan Manual (BOS Salur / Daerah Lain)</option>
                </select>
              </div>
              <div class="field">
                <label for="st-unit">Satuan Biaya BOS / Murid / Tahun (Rp)</label>
                <input class="input num" id="st-unit" name="unitCost" type="number" min="0" step="10000" value="${s.unitCost}" />
              </div>
            </div>
            <div class="hint" style="margin-top:-8px">Pasal 25 &amp; 72 Permendikdasmen 8/2026 · Satuan biaya majemuk ditetapkan per daerah dalam Kepmendikdasmen No. 1/P/2026 (SMP Kab. Pasuruan: Rp 1.130.000/murid/tahun).</div>
            <div class="field-row-2">
              <div class="field">
                <label for="st-students">Jumlah Murid Ber-NISN (Dapodik 31 Agu)</label>
                <input class="input num" id="st-students" name="students" type="number" min="0" value="${s.students}" />
              </div>
              <div class="field" style="justify-content:center">
                <label class="check-item" style="font-weight:500;font-size:13px;margin-top:16px;white-space:normal;align-items:flex-start;line-height:1.35">
                  <input type="checkbox" name="isSpecial60" style="margin-top:2px;flex:none" ${s.isSpecial60 ? 'checked' : ''} />
                  <span>Satu Atap / Sekolah Terintegrasi / SLB / Daerah Khusus</span>
                </label>
                <span class="hint">Pasal 26(1): jika murid &lt; 60, alokasi otomatis dihitung 60 murid.</span>
              </div>
            </div>
            <div class="form-actions" style="border-top:0;padding-top:4px">
              <button type="submit" class="btn primary">Simpan Identitas</button>
            </div>
          </form>
        </section>

        <!-- Section 2: Signatories, Rekening (Pasal 33) & Tim BOS (Pasal 65) -->
        <section class="settings-section">
          <div class="settings-info">
            <h2>Rekening, Penandatangan &amp; Tim BOS</h2>
            <p>Sesuai <strong>Pasal 33</strong>, nama rekening harus sesuai Dapodik &amp; diawali NPSN. Sesuai <strong>Pasal 65</strong>, Tim BOS terdiri dari Kepala Sekolah, Bendahara, unsur Guru, Komite, dan Orang Tua/Wali Murid.</p>
            <div class="settings-summary">
              <div>Bank Giro: <strong>${F.esc(s.bankName || '—')}</strong></div>
              <div>No. Rekening: <strong class="mono">${F.esc(s.bankAccount || '—')}</strong></div>
              <div>Cek Nama Rek. NPSN (Ps. 33): <strong style="color:${c.rekeningOk ? 'var(--positive)' : 'var(--warning)'}">${c.rekeningOk ? 'Sesuai (diawali NPSN)' : 'Perlu diawali NPSN'}</strong></div>
              <div>Total SilPA Awal: <strong class="num">${F.rp(ob.bank + ob.tunai)}</strong></div>
            </div>
          </div>

          <form class="settings-panel form-stack" id="settings-bank-form">
            <div class="field-row-2">
              <div class="field">
                <label for="st-principal">Kepala Sekolah (Penanggung Jawab)</label>
                <input class="input" id="st-principal" name="principal" placeholder="Nama lengkap & gelar" value="${F.esc(s.principal)}" />
              </div>
              <div class="field">
                <label for="st-principal-nip">NIP Kepala Sekolah</label>
                <input class="input mono" id="st-principal-nip" name="principalNip" value="${F.esc(s.principalNip)}" />
              </div>
            </div>
            <div class="field-row-2">
              <div class="field">
                <label for="st-treasurer">Bendahara BOSP</label>
                <input class="input" id="st-treasurer" name="treasurer" placeholder="Nama lengkap & gelar" value="${F.esc(s.treasurer)}" />
              </div>
              <div class="field">
                <label for="st-treasurer-nip">NIP Bendahara</label>
                <input class="input mono" id="st-treasurer-nip" name="treasurerNip" value="${F.esc(s.treasurerNip)}" />
              </div>
            </div>

            <div class="field-row-2">
              <div class="field">
                <label for="st-tim-guru">Anggota Tim BOS — Unsur Guru (Ps. 65)</label>
                <input class="input" id="st-tim-guru" name="timGuru" placeholder="1 orang dari unsur guru" value="${F.esc(tb.guru || '')}" />
              </div>
              <div class="field">
                <label for="st-tim-komite">Anggota Tim BOS — Unsur Komite</label>
                <input class="input" id="st-tim-komite" name="timKomite" placeholder="1 orang dari unsur Komite Sekolah" value="${F.esc(tb.komite || '')}" />
              </div>
            </div>
            <div class="field">
              <label for="st-tim-wali">Anggota Tim BOS — Unsur Orang Tua / Wali Murid (di luar Komite)</label>
              <input class="input" id="st-tim-wali" name="timWali" placeholder="Dipilih KS & Komite tanpa konflik kepentingan (Pasal 65 ayat 4)" value="${F.esc(tb.waliMurid || '')}" />
            </div>

            <div class="field-row-2">
              <div class="field">
                <label for="st-bank-name">Nama Bank Penyalur BOS</label>
                <input class="input" id="st-bank-name" name="bankName" placeholder="Contoh: Bank Jatim / Bank BJB" value="${F.esc(s.bankName)}" />
              </div>
              <div class="field">
                <label for="st-bank-acc">Nomor Rekening Giro BOS</label>
                <input class="input mono" id="st-bank-acc" name="bankAccount" value="${F.esc(s.bankAccount)}" />
              </div>
            </div>
            <div class="field">
              <label for="st-bank-acc-name">Nama Rekening Satuan Pendidikan (Pasal 33)</label>
              <input class="input" id="st-bank-acc-name" name="bankAccountName" placeholder="Contoh: 20549652 SMPN 3 Pasrepan Satu Atap" value="${F.esc(s.bankAccountName || '')}" />
              <span class="hint">Sesuai Pasal 33 ayat (1), nama rekening harus diawali NPSN dan sesuai Dapodik.</span>
            </div>
            <div class="field-row-2">
              <div class="field">
                <label for="st-ob-bank">Saldo Awal SilPA — Bank (Rp)</label>
                <input class="input num" id="st-ob-bank" name="openingBank" type="number" min="0" value="${ob.bank}" />
              </div>
              <div class="field">
                <label for="st-ob-tunai">Saldo Awal SilPA — Kas Tunai (Rp)</label>
                <input class="input num" id="st-ob-tunai" name="openingTunai" type="number" min="0" value="${ob.tunai}" />
              </div>
            </div>
            <div class="form-actions" style="border-top:0;padding-top:4px">
              <button type="submit" class="btn primary">Simpan Rekening &amp; Tim BOS</button>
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
                <div class="cell-sub">${state.transactions.length} transaksi · ${state.debts.length} hutang/piutang · 10 pos RKAS</div>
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

    const presetSel = root.querySelector('#st-unit-preset');
    const unitInput = root.querySelector('#st-unit');
    presetSel?.addEventListener('change', () => {
      const chosen = presets.find((p) => p.id === presetSel.value);
      if (chosen && unitInput) {
        unitInput.value = String(chosen.amount);
      }
    });
    unitInput?.addEventListener('input', () => {
      if (!presetSel) return;
      const val = Number(unitInput.value);
      const found = presets.find((p) => p.amount === val);
      presetSel.value = found ? found.id : 'custom';
    });

    root.querySelector('#settings-school-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const fullName = String(fd.get('name')).trim();
      window.BOSStore.updateSchool({
        name: fullName,
        shortName: fullName.replace(/^SMP Negeri\s+/i, 'SMPN ').replace(/^SD Negeri\s+/i, 'SDN ').slice(0, 24),
        npsn: String(fd.get('npsn') || '').trim(),
        address: String(fd.get('address') || '').trim(),
        status: fd.get('status') === 'swasta' ? 'swasta' : 'negeri',
        isSpecial60: fd.get('isSpecial60') === 'on',
        students: Math.max(0, Number(fd.get('students'))),
        unitCostPreset: String(fd.get('unitCostPreset') || 'custom'),
        unitCost: Math.max(0, Number(fd.get('unitCost'))),
      });
      window.BOSModals.toast('Identitas sekolah & ketentuan Juknis BOS 2026 tersimpan.');
    });

    root.querySelector('#settings-bank-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      window.BOSStore.updateSchool(
        {
          principal: String(fd.get('principal') || '').trim(),
          principalNip: String(fd.get('principalNip') || '').trim(),
          treasurer: String(fd.get('treasurer') || '').trim(),
          treasurerNip: String(fd.get('treasurerNip') || '').trim(),
          bankName: String(fd.get('bankName') || '').trim(),
          bankAccount: String(fd.get('bankAccount') || '').trim(),
          bankAccountName: String(fd.get('bankAccountName') || '').trim(),
          timBos: {
            guru: String(fd.get('timGuru') || '').trim(),
            komite: String(fd.get('timKomite') || '').trim(),
            waliMurid: String(fd.get('timWali') || '').trim(),
          },
        },
        {
          bank: Math.max(0, Number(fd.get('openingBank'))),
          tunai: Math.max(0, Number(fd.get('openingTunai'))),
        }
      );
      window.BOSModals.toast('Rekening, penandatangan, Tim BOS, dan SilPA awal diperbarui.');
    });

    root.querySelector('#btn-export-json')?.addEventListener('click', () => {
      const snap = JSON.stringify(window.BOSStore.getState(), null, 2);
      F.downloadFile(`JAGABOS-Backup-${s.npsn || 'sekolah'}-${s.fiscalYear}.json`, snap, 'application/json;charset=utf-8');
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
