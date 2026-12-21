// KasBOS — Anggaran RKAS (Rencana Kegiatan & Anggaran Sekolah per Komponen BOS)
window.BOSViews = window.BOSViews || {};

window.BOSViews.anggaran = (() => {
  const F = window.BOSFormat;

  function render(root) {
    const state = window.BOSStore.getState();
    const compData = window.BOSStore.getComponentBreakdown('all');
    const expectedBosp = state.school.students * state.school.unitCost;
    const totalAvailableSource = expectedBosp + state.openingBalances.bank + state.openingBalances.tunai;
    const paguDiff = totalAvailableSource - compData.totalPlanned;

    // Key compliance benchmarks against total planned RKAS
    const findRow = (id) => compData.rows.find((r) => r.id === id) || { spent: 0, planned: 0 };
    const totalPagu = compData.totalPlanned || 1;
    const honorRow = findRow('07.12');
    const honorShare = honorRow.spent / totalPagu;
    const sarprasShare = findRow('05.08').spent / totalPagu;
    const perpusShare = findRow('02.02').spent / totalPagu;
    const dayaShare = findRow('06.07').spent / totalPagu;
    const honorOverCap = honorShare > 0.20;

    root.innerHTML = `
      <div class="title-row">
        <div class="title-left">
          <h1>Anggaran RKAS TA ${state.school.fiscalYear}</h1>
          <p class="sub">
            Perbandingan pagu, realisasi belanja, dan komitmen hutang aktif untuk 8 komponen BOSP ·
            ${honorOverCap
              ? `<span class="finding-neg">Realisasi Honor Non-ASN (${F.pct(honorShare, 1)}) melebihi batas 20%</span>`
              : `Honor Non-ASN saat ini <strong>${F.pct(honorShare, 1)}</strong> (aman di bawah batas 20%)`}
          </p>
        </div>
        <div class="title-actions">
          <button type="button" class="btn" id="rkas-export-csv">Ekspor RKAS (.csv)</button>
          <button type="button" class="btn primary" id="rkas-add-expense">+ Catat Belanja</button>
        </div>
      </div>

      ${Math.abs(paguDiff) > 0 ? `
        <div class="notice-strip">
          <span>Selisih antara sumber dana (BOSP ${F.rp(expectedBosp)} + SilPA ${F.rp(state.openingBalances.bank + state.openingBalances.tunai)}) dengan total pagu RKAS saat ini sebesar <strong>${F.rpSigned(paguDiff, true)}</strong>.</span>
          <a href="#pengaturan" class="card-link">Cek alokasi</a>
        </div>
      ` : ''}

      <!-- Divided 4-Cell KPI Strip -->
      <section class="kpis" aria-label="Ringkasan pagu RKAS">
        <div class="kpi">
          <div class="kpi-label">Total Pagu RKAS</div>
          <div class="kpi-value num">${F.rp(compData.totalPlanned)}</div>
          <div class="kpi-note">${state.school.students} siswa × ${F.rp(state.school.unitCost)} + SilPA</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Realisasi Belanja</div>
          <div class="kpi-value num">${F.rp(compData.totalSpent)}</div>
          <div class="kpi-note"><strong>${F.pct(compData.absorptionRatio, 1)}</strong> terserap di Buku Kas Umum</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Komitmen (Hutang Aktif)</div>
          <div class="kpi-value num">${F.rp(compData.totalCommitted)}</div>
          <div class="kpi-note">${F.pct(compData.totalCommitted / totalPagu, 1)} dari pagu · menunggu pelunasan</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Sisa Pagu Bebas</div>
          <div class="kpi-value num" style="color:${compData.totalRemaining < 0 ? 'var(--negative)' : 'var(--navy-900)'}">${F.rp(compData.totalRemaining)}</div>
          <div class="kpi-note">Tersedia untuk belanja baru TA ${state.school.fiscalYear}</div>
        </div>
      </section>

      <!-- 2-Column Analytical Row: Compliance Bullet (6 cols) + Top Utilization (6 cols) -->
      <section class="grid section-gap" aria-label="Kepatuhan juknis dan serapan anggaran">
        <article class="panel span-6">
          <div class="panel-head">
            <div>
              <h2>Proporsi Realisasi vs Acuan Juknis BOS</h2>
              <div class="panel-sub">Persentase realisasi tiap pos terhadap total pagu · garis vertikal = acuan/batas</div>
            </div>
          </div>
          <div id="rkas-bullet"></div>
        </article>

        <article class="panel span-6">
          <div class="panel-head">
            <div>
              <h2>Serapan Tertinggi (Realisasi + Komitmen)</h2>
              <div class="panel-sub">Navy = sudah dibayar · Sand = komitmen faktur hutang berjalan</div>
            </div>
          </div>
          <div id="rkas-plan-top"></div>
        </article>
      </section>

      <!-- Complete 8-Component RKAS Table -->
      <section class="panel section-gap" aria-label="Tabel rincian 8 komponen RKAS">
        <div class="panel-head">
          <div>
            <h2>Rincian 8 Komponen Belanja BOSP</h2>
            <div class="panel-sub">Klik "Atur Pagu" untuk menyesuaikan alokasi anggaran sesuai perubahan RKAS ARKAS</div>
          </div>
          <span class="panel-meta">8 komponen standar</span>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Kode &amp; Komponen BOS</th>
                <th class="n">Pagu RKAS</th>
                <th class="n">Realisasi</th>
                <th class="n">Komitmen</th>
                <th class="n">Sisa Bebas</th>
                <th class="n">Serapan</th>
                <th class="n">Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${compData.rows.map((r) => {
                const over = r.remaining < 0;
                return `
                  <tr>
                    <td>
                      <span class="cell-main"><span class="mono" style="color:var(--muted);margin-right:6px">${r.code}</span>${F.esc(r.name)}</span>
                      <span class="cell-sub">${F.esc(r.ruleNote)}</span>
                    </td>
                    <td class="n num" style="font-weight:500">${F.rp(r.planned)}</td>
                    <td class="n num" style="font-weight:600;color:var(--navy-900)">${F.rp(r.spent)}</td>
                    <td class="n num" style="color:${r.committed > 0 ? 'var(--warning)' : 'var(--faint)'}">${r.committed > 0 ? F.rp(r.committed) : '—'}</td>
                    <td class="n num" style="font-weight:600;color:${over ? 'var(--negative)' : 'var(--navy-900)'}">${F.rp(r.remaining)}</td>
                    <td class="n num">
                      <span class="pill ${r.ratio > 1 ? 'neg' : r.ratio > 0.85 ? 'warn' : 'navy'}">${F.pct(r.ratio, 1)}</span>
                    </td>
                    <td class="n">
                      <button type="button" class="text-action" data-edit-budget="${r.id}">Atur Pagu</button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;

    // Render charts
    window.BOSCharts.bullet(root.querySelector('#rkas-bullet'), [
      { label: 'Honor Non-ASN (07.12)', value: honorShare, target: 0.20, isCap: true },
      { label: 'Sarpras (05.08)', value: sarprasShare, target: 0.20, isCap: false },
      { label: 'Perpustakaan (02.02)', value: perpusShare, target: 0.14, isCap: false },
      { label: 'Daya & Jasa (06.07)', value: dayaShare, target: 0.11, isCap: false },
    ]);

    window.BOSCharts.plan(
      root.querySelector('#rkas-plan-top'),
      compData.rows.slice(0, 4).map((r) => ({
        label: `${r.code} · ${r.short}`,
        planned: r.planned,
        spent: r.spent,
        committed: r.committed,
      }))
    );

    // Wire events
    root.querySelector('#rkas-add-expense')?.addEventListener('click', () => window.BOSModals.openTransactionModal(null, 'kredit'));
    root.querySelector('#rkas-export-csv')?.addEventListener('click', () => {
      F.exportCSV(
        `RKAS-BOS-${state.school.fiscalYear}.csv`,
        ['Kode', 'Komponen BOS', 'Pagu RKAS (Rp)', 'Realisasi (Rp)', 'Komitmen Hutang (Rp)', 'Sisa Bebas (Rp)', 'Serapan (%)'],
        compData.rows.map((r) => [r.code, r.name, r.planned, r.spent, r.committed, r.remaining, (r.ratio * 100).toFixed(1)])
      );
      window.BOSModals.toast('Rekap Anggaran RKAS (.csv) berhasil diunduh.');
    });
    root.querySelectorAll('[data-edit-budget]').forEach((btn) => {
      btn.addEventListener('click', () => window.BOSModals.openBudgetModal(btn.dataset.editBudget));
    });
  }

  return { render };
})();
