// JAGABOS — Halaman Hasil Input Usulan Kebutuhan (/hasil-usulan)
window.BOSViews = window.BOSViews || {};

window.BOSViews.hasilUsulan = (() => {
  const F = window.BOSFormat;
  const uiState = {
    tab: 'all', // 'all' | 'menunggu' | 'disetujui' | 'ditolak'
    query: '',
    syncStatus: 'idle', // 'idle' | 'syncing' | 'online' | 'offline'
    hasAutoSynced: false,
  };

  function syncBadge() {
    if (uiState.syncStatus === 'syncing') return '<span class="pill">Menyinkronkan…</span>';
    if (uiState.syncStatus === 'online') return '<span class="pill pos">Online · Supabase</span>';
    if (uiState.syncStatus === 'offline') return '<span class="pill warn">Offline (Lokal)</span>';
    return '<span class="pill">Menghubungkan…</span>';
  }

  function statusPill(status) {
    if (status === 'disetujui') return '<span class="pill pos">Disetujui</span>';
    if (status === 'ditolak') return '<span class="pill neg">Ditolak</span>';
    return '<span class="pill warn">Menunggu</span>';
  }

  function openDetailModal(item) {
    const rows = item.items || [];
    const comp = item.komponen ? window.BOSStore.getComponent(item.komponen) : null;

    window.BOSModals.open({
      title: `Usulan ${item.nomor}`,
      sub: `${item.kegiatan || 'Usulan Kebutuhan Barang / Jasa'} · ${F.dateLong(item.tanggal)}`,
      html: `
        <div class="form-stack">
          <div class="settings-summary" style="margin-top:0">
            <div><strong>Status:</strong> ${statusPill(item.status)}</div>
            <div><strong>Peminta Barang:</strong> ${F.esc(item.nama || '—')}${item.jabatan ? ` (${F.esc(item.jabatan)})` : ''}</div>
            <div><strong>Penerima Barang:</strong> ${F.esc(item.penerimaNama || '—')}${item.penerimaJabatan ? ` (${F.esc(item.penerimaJabatan)})` : ''}</div>
            <div><strong>Sumber Dana / Sifat:</strong> ${F.esc(item.sumber)} · ${F.esc(item.prioritas)}</div>
            ${comp ? `<div><strong>Komponen RKAS:</strong> ${comp.code} — ${F.esc(comp.name)}</div>` : ''}
            ${item.dibutuhkan ? `<div><strong>Tgl. Dibutuhkan:</strong> ${F.dateLong(item.dibutuhkan)}</div>` : ''}
            ${item.urgensi ? `<div><strong>Urgensi:</strong> ${F.esc(item.urgensi)}</div>` : ''}
          </div>

          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>No</th>
                  <th>Uraian Barang / Jasa</th>
                  <th class="n">Vol.</th>
                  <th class="n">Harga Satuan</th>
                  <th class="n">Jumlah</th>
                </tr>
              </thead>
              <tbody>
                ${rows.length ? rows.map((r, i) => {
                  const sub = Math.round((Number(r.qty) || 0) * (Number(r.price) || 0));
                  return `
                    <tr>
                      <td class="num">${i + 1}</td>
                      <td>
                        <span class="cell-main">${F.esc(r.name || '—')}</span>
                        ${r.note ? `<span class="cell-sub">${F.esc(r.note)}</span>` : ''}
                      </td>
                      <td class="n num">${F.esc(r.qty || '0')} ${F.esc(r.unit || '')}</td>
                      <td class="n num">${F.rp(r.price || 0)}</td>
                      <td class="n num" style="font-weight:600">${F.rp(sub)}</td>
                    </tr>
                  `;
                }).join('') : '<tr><td colspan="5" style="text-align:center;color:var(--muted)">Tidak ada rincian barang.</td></tr>'}
                <tr style="background:var(--sand-well);font-weight:700">
                  <td colspan="4" class="n">Total Estimasi</td>
                  <td class="n num">${F.rp(item.totalAmount)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="form-actions" style="flex-wrap:wrap">
            <button type="button" class="btn sm danger" id="hu-det-tolak">Tolak</button>
            <button type="button" class="btn sm" id="hu-det-setuju">Setujui</button>
            <button type="button" class="btn sm primary" id="hu-det-bast">Buat Berita Acara</button>
          </div>
        </div>
      `,
      onMount(body) {
        body.querySelector('#hu-det-setuju')?.addEventListener('click', () => {
          window.BOSStore.updateUsulanStatus(item.id, 'disetujui');
          window.BOSModals.close();
          window.BOSModals.toast(`Usulan ${item.nomor} disetujui.`);
        });
        body.querySelector('#hu-det-tolak')?.addEventListener('click', () => {
          window.BOSStore.updateUsulanStatus(item.id, 'ditolak');
          window.BOSModals.close();
          window.BOSModals.toast(`Usulan ${item.nomor} ditandai ditolak.`);
        });
        body.querySelector('#hu-det-bast')?.addEventListener('click', () => {
          window.BOSModals.close();
          sendToBeritaAcara(item);
        });
      },
    });
  }

  function sendToBeritaAcara(item) {
    const ba = window.BOSStore.addBeritaAcara({
      date: item.dibutuhkan || window.BOSStore.getState().today,
      kegiatan: item.kegiatan || `Tindak Lanjut Usulan ${item.nomor}`,
      komponen: item.komponen || '',
      pemintaNama: item.nama || '',
      pemintaJabatan: item.jabatan || '',
      penerimaNama: item.penerimaNama || '',
      penerimaJabatan: item.penerimaJabatan || '',
      notes: item.urgensi || '',
      items: (item.items || []).map((r) => ({
        name: r.name || '',
        unit: r.unit || '',
        qty: r.qty || '',
        condition: 'Baik',
        note: r.note || '',
      })),
    });
    window.BOSModals.toast(`Berita Acara ${ba.number} dibuat dari usulan ${item.nomor}.`);
    location.hash = '#laporan';
    if (window.BOSViews.laporan.openBeritaAcaraTab) {
      window.BOSViews.laporan.openBeritaAcaraTab(ba.id);
    }
  }

  function render(root) {
    const state = window.BOSStore.getState();
    const list = state.usulanList || [];

    const countAll = list.length;
    const countWait = list.filter((u) => u.status === 'menunggu').length;
    const countOk = list.filter((u) => u.status === 'disetujui').length;
    const countNo = list.filter((u) => u.status === 'ditolak').length;
    const totalEstimateAll = list.reduce((s, u) => s + (u.totalAmount || 0), 0);

    const q = uiState.query.trim().toLowerCase();
    const filtered = list.filter((u) => {
      if (uiState.tab !== 'all' && u.status !== uiState.tab) return false;
      if (q) {
        const hay = `${u.nomor} ${u.nama} ${u.penerimaNama} ${u.kegiatan} ${u.jabatan}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    root.innerHTML = `
      <div class="title-row">
        <div class="title-left">
          <h1>Hasil Usulan Kebutuhan</h1>
          <p class="sub">Rekapitulasi online seluruh formulir dari <strong>/usulan</strong> · ${syncBadge()}</p>
        </div>
        <div class="title-actions">
          <button type="button" class="btn" id="hu-refresh-online">Muat Ulang</button>
          <button type="button" class="btn" id="hu-copy-link">Salin Link /usulan</button>
          <button type="button" class="btn" id="hu-export-csv">Ekspor CSV</button>
          <a href="/usulan" class="btn primary">+ Isi Usulan Baru</a>
        </div>
      </div>

      <section class="kpis" aria-label="Ringkasan hasil usulan">
        <div class="kpi">
          <div class="kpi-label">Total Usulan Masuk</div>
          <div class="kpi-value num">${countAll}</div>
          <div class="kpi-note">Semua pengajuan tercatat</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Menunggu Persetujuan</div>
          <div class="kpi-value num">${countWait}</div>
          <div class="kpi-note">${countWait > 0 ? `<span class="warn">Perlu ditinjau</span>` : 'Tidak ada antrean'}</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Disetujui</div>
          <div class="kpi-value num">${countOk}</div>
          <div class="kpi-note"><span class="pos">Siap dibuatkan Berita Acara</span></div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Total Estimasi Diajukan</div>
          <div class="kpi-value num">${F.rp(totalEstimateAll)}</div>
          <div class="kpi-note">Akumulasi nilai usulan</div>
        </div>
      </section>

      <section class="section-gap">
        <div class="tabs" role="tablist">
          <button type="button" class="tab-btn" role="tab" data-hu-tab="all" aria-selected="${uiState.tab === 'all'}">Semua <span class="tab-count num">${countAll}</span></button>
          <button type="button" class="tab-btn" role="tab" data-hu-tab="menunggu" aria-selected="${uiState.tab === 'menunggu'}">Menunggu <span class="tab-count num">${countWait}</span></button>
          <button type="button" class="tab-btn" role="tab" data-hu-tab="disetujui" aria-selected="${uiState.tab === 'disetujui'}">Disetujui <span class="tab-count num">${countOk}</span></button>
          <button type="button" class="tab-btn" role="tab" data-hu-tab="ditolak" aria-selected="${uiState.tab === 'ditolak'}">Ditolak <span class="tab-count num">${countNo}</span></button>
        </div>

        <div class="filters-bar">
          <input type="search" class="input toolbar-ctrl" id="hu-search" style="min-width:240px;max-width:340px;flex:1" placeholder="Cari nomor, peminta, penerima, atau kegiatan..." value="${F.esc(uiState.query)}" />
          <span class="spacer"></span>
          <span class="stamp num">Menampilkan ${filtered.length} usulan</span>
        </div>

        <div class="panel">
          ${filtered.length ? `
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Nomor &amp; Tanggal</th>
                    <th>Peminta &amp; Penerima</th>
                    <th>Kegiatan &amp; Item</th>
                    <th>Status</th>
                    <th class="n">Total Estimasi</th>
                    <th class="n">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  ${filtered.map((u) => `
                    <tr>
                      <td style="white-space:nowrap">
                        <span class="cell-main mono">${F.esc(u.nomor)}</span>
                        <span class="cell-sub">${F.dateShort(u.tanggal)}</span>
                      </td>
                      <td>
                        <span class="cell-main">${F.esc(u.nama || '—')}</span>
                        <span class="cell-sub">Penerima: ${F.esc(u.penerimaNama || '—')}</span>
                      </td>
                      <td>
                        <span class="cell-main">${F.esc(u.kegiatan || 'Usulan Barang / Jasa')}</span>
                        <span class="cell-sub">${(u.items || []).length} item · ${F.esc(u.prioritas)}</span>
                      </td>
                      <td>${statusPill(u.status)}</td>
                      <td class="n num" style="font-weight:600;color:var(--navy-900)">${F.rp(u.totalAmount)}</td>
                      <td class="n" style="white-space:nowrap">
                        <button type="button" class="btn sm" data-hu-view="${u.id}">Lihat</button>
                        <button type="button" class="text-action" data-hu-bast="${u.id}">BAST</button>
                        <button type="button" class="text-action neg" data-hu-del="${u.id}">Hapus</button>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          ` : `
            <div class="empty-box">
              <div>Belum ada hasil input usulan kebutuhan${uiState.tab !== 'all' ? ' pada status ini' : ''}.</div>
              <a href="/usulan" class="btn sm primary">Buka Formulir /usulan</a>
            </div>
          `}
        </div>
      </section>
    `;

    const runSync = async () => {
      uiState.syncStatus = 'syncing';
      const res = await window.BOSStore.syncUsulanFromCloud();
      uiState.syncStatus = res.ok ? 'online' : 'offline';
      const currentRoot = document.getElementById('view-root');
      if (currentRoot && document.body.dataset.page === 'hasil-usulan') render(currentRoot);
    };

    if (!uiState.hasAutoSynced) {
      uiState.hasAutoSynced = true;
      runSync();
    }

    root.querySelector('#hu-refresh-online')?.addEventListener('click', () => {
      window.BOSModals.toast('Menyinkronkan data dari Supabase…');
      runSync();
    });

    root.querySelectorAll('[data-hu-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.tab = btn.dataset.huTab;
        render(root);
      });
    });
    root.querySelector('#hu-search')?.addEventListener('input', (e) => {
      uiState.query = e.target.value;
      render(root);
      const inp = root.querySelector('#hu-search');
      if (inp) {
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
    });
    root.querySelector('#hu-copy-link')?.addEventListener('click', async () => {
      const shareUrl = `${location.origin}/usulan`;
      try {
        await navigator.clipboard.writeText(shareUrl);
        window.BOSModals.toast(`Link disalin: ${shareUrl}`);
      } catch {
        prompt('Salin tautan formulir Usulan Kebutuhan:', shareUrl);
      }
    });
    root.querySelector('#hu-export-csv')?.addEventListener('click', () => {
      F.exportCSV(
        `Hasil-Usulan-Kebutuhan-${state.school.fiscalYear}.csv`,
        ['Nomor', 'Tanggal', 'Peminta', 'Penerima', 'Kegiatan', 'Prioritas', 'Jumlah Item', 'Total Estimasi (Rp)', 'Status'],
        filtered.map((u) => [u.nomor, u.tanggal, u.nama, u.penerimaNama, u.kegiatan, u.prioritas, (u.items || []).length, u.totalAmount, u.status])
      );
      window.BOSModals.toast('Rekap hasil usulan (.csv) berhasil diunduh.');
    });
    root.querySelectorAll('[data-hu-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = list.find((u) => u.id === btn.dataset.huView);
        if (item) openDetailModal(item);
      });
    });
    root.querySelectorAll('[data-hu-bast]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = list.find((u) => u.id === btn.dataset.huBast);
        if (item) sendToBeritaAcara(item);
      });
    });
    root.querySelectorAll('[data-hu-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = list.find((u) => u.id === btn.dataset.huDel);
        if (item && confirm(`Hapus hasil usulan ${item.nomor}?`)) {
          window.BOSStore.deleteUsulan(item.id);
          window.BOSModals.toast(`Usulan ${item.nomor} dihapus.`);
        }
      });
    });
  }

  return { render };
})();
