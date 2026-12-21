// JAGABOS — Anggaran RKAS & Kepatuhan Juknis Permendikdasmen No. 8 Tahun 2026
window.BOSViews = window.BOSViews || {};

window.BOSViews.anggaran = (() => {
  const F = window.BOSFormat;

  function openJuknisGuideModal() {
    const J = window.BOSData.JUKNIS_2026;
    window.BOSModals.open({
      title: `Panduan ${J.regulation}`,
      sub: `Diundangkan ${J.enacted} · Prinsip: ${J.principles.join(', ')} (Pasal 2)`,
      html: `
        <div class="form-stack" style="font-size:13px;line-height:1.5">
          <div>
            <div style="font-weight:600;color:var(--navy-900);margin-bottom:6px">1. Batas Persentase Wajib &amp; Maksimal (Pasal 42)</div>
            <ul style="margin:0;padding-left:18px;display:grid;gap:4px;color:var(--muted)">
              <li><strong style="color:var(--navy-900)">Pengembangan Perpustakaan (02.02):</strong> Wajib <strong>minimal 10%</strong> dari alokasi BOS Reguler untuk penyediaan buku (buku.kemendikdasmen.go.id).</li>
              <li><strong style="color:var(--navy-900)">Pemeliharaan Sarpras (05.08):</strong> <strong>Maksimal 20%</strong> dari alokasi BOS Reguler, hanya perbaikan kerusakan ringan nonstruktural.</li>
              <li><strong style="color:var(--navy-900)">Pembayaran Honor (07.12):</strong> <strong>Maksimal 20%</strong> (Satuan Pendidikan Negeri) atau <strong>40%</strong> (Swasta/Masyarakat).</li>
              <li><strong style="color:var(--navy-900)">Syarat Penerima Honor (Pasal 43):</strong> Guru — ${F.esc(J.honorRequirements.guru)} Tendik — ${F.esc(J.honorRequirements.tendik)}</li>
              <li><strong style="color:var(--navy-900)">Aturan 60 Murid (Pasal 26):</strong> SLB, Sekolah Terintegrasi (Satu Atap), dan Daerah Khusus dengan murid &lt; 60 dihitung <strong>60 murid</strong>.</li>
              <li><strong style="color:var(--navy-900)">Satuan Biaya BOS Reguler (Pasal 25 &amp; 72):</strong> Ditetapkan majemuk per daerah oleh Menteri (<strong>Kepmendikdasmen No. 1/P/2026</strong>). Untuk Kab. Pasuruan: SD Rp 920.000, SMP Rp 1.130.000, SMA Rp 1.540.000, SMK Rp 1.640.000, SLB Rp 3.590.000 per murid/tahun.</li>
            </ul>
          </div>

          <div style="border-top:1px solid var(--rule);padding-top:12px">
            <div style="font-weight:600;color:var(--navy-900);margin-bottom:6px">2. Tenggat Pelaporan &amp; Syarat Penyaluran (Pasal 56–60)</div>
            <ul style="margin:0;padding-left:18px;display:grid;gap:6px;color:var(--muted)">
              ${J.deadlines.map((d) => `<li><strong style="color:var(--navy-900)">${F.esc(d.label)}</strong> (${F.esc(d.due)}): ${F.esc(d.note)}</li>`).join('')}
            </ul>
          </div>

          <div style="border-top:1px solid var(--rule);padding-top:12px">
            <div style="font-weight:600;color:var(--negative);margin-bottom:6px">3. 15 Larangan Penggunaan Dana BOSP (Pasal 66 ayat 1)</div>
            <ol style="margin:0;padding-left:18px;display:grid;gap:4px;color:var(--muted)">
              ${J.prohibitions.map((p) => `<li>${F.esc(p)}</li>`).join('')}
            </ol>
          </div>
        </div>
      `,
    });
  }

  function render(root) {
    const state = window.BOSStore.getState();
    const s = state.school;
    const compData = window.BOSStore.getComponentBreakdown('all');
    const c = window.BOSStore.getJuknisCompliance();
    const J = window.BOSData.JUKNIS_2026;

    const totalAvailableSource = c.annualBosReguler + state.openingBalances.bank + state.openingBalances.tunai;
    const paguDiff = totalAvailableSource - compData.totalPlanned;
    const totalPagu = compData.totalPlanned || 1;
    const honorCapPct = Math.round(c.honorCap * 100);
    const statusLabel = s.status === 'swasta' ? 'Swasta' : 'Negeri';

    const subStatus = c.issues.length
      ? c.issues.map((x) => `<span class="${x.level === 'neg' ? 'finding-neg' : ''}" style="${x.level === 'warn' ? 'color:var(--warning);font-weight:500' : ''}">${F.esc(x.text)}</span>`).join(' · ')
      : `Acuan ${J.regulation} · Honor ${statusLabel} ${F.pct(c.honorShare, 1)} (maks. ${honorCapPct}%), Sarpras ${F.pct(c.sarprasShare, 1)} (maks. 20%), Perpustakaan ${F.pct(c.perpusShare, 1)} (wajib ≥10%)`;

    root.innerHTML = `
      <div class="title-row">
        <div class="title-left">
          <h1>Anggaran RKAS TA ${s.fiscalYear}</h1>
          <p class="sub">${subStatus}</p>
        </div>
        <div class="title-actions">
          <button type="button" class="btn" id="rkas-juknis-guide">Panduan Juknis 2026</button>
          <button type="button" class="btn" id="rkas-export-csv">Ekspor RKAS (.csv)</button>
          <button type="button" class="btn primary" id="rkas-add-expense">+ Catat Belanja</button>
        </div>
      </div>

      ${Math.abs(paguDiff) > 0 && totalAvailableSource > 0 ? `
        <div class="notice-strip">
          <span>Selisih antara sumber dana (BOS Reguler ${F.rp(c.annualBosReguler)} + SilPA ${F.rp(state.openingBalances.bank + state.openingBalances.tunai)}) dengan total pagu RKAS sebesar <strong>${F.rpSigned(paguDiff, true)}</strong>.</span>
          <a href="#pengaturan" class="card-link">Cek alokasi</a>
        </div>
      ` : ''}

      <!-- Divided 4-Cell KPI Strip -->
      <section class="kpis" aria-label="Ringkasan pagu RKAS">
        <div class="kpi">
          <div class="kpi-label">Total Pagu RKAS</div>
          <div class="kpi-value num">${F.rp(compData.totalPlanned)}</div>
          <div class="kpi-note">
            ${c.pasal26Applied
              ? `<strong>${c.effectiveStudents} murid</strong> (Pasal 26: riil ${c.rawStudents}) × ${F.rp(s.unitCost)}`
              : `${c.effectiveStudents} murid × ${F.rp(s.unitCost)} + SilPA`}
          </div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Realisasi Belanja</div>
          <div class="kpi-value num">${F.rp(compData.totalSpent)}</div>
          <div class="kpi-note"><strong>${F.pct(compData.absorptionRatio, 1)}</strong> terserap di Buku Kas Umum</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Komitmen (Hutang Aktif)</div>
          <div class="kpi-value num">${F.rp(compData.totalCommitted)}</div>
          <div class="kpi-note">${compData.totalPlanned > 0 ? F.pct(compData.totalCommitted / totalPagu, 1) : '0,0%'} dari pagu · menunggu pelunasan</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Sisa Pagu Bebas</div>
          <div class="kpi-value num" style="color:${compData.totalRemaining < 0 ? 'var(--negative)' : 'var(--navy-900)'}">${F.rp(compData.totalRemaining)}</div>
          <div class="kpi-note">Tersedia untuk belanja baru TA ${s.fiscalYear}</div>
        </div>
      </section>

      <!-- 2-Column Analytical Row: Juknis 2026 Compliance (6 cols) + Top Utilization (6 cols) -->
      <section class="grid section-gap" aria-label="Kepatuhan juknis 2026 dan serapan anggaran">
        <article class="panel span-6">
          <div class="panel-head">
            <div>
              <h2>Kepatuhan Batas Juknis BOS 2026</h2>
              <div class="panel-sub">${J.regulation} · Pasal 42 (batas pagu) &amp; Pasal 58 (syarat Tahap II)</div>
            </div>
            <span class="pill ${c.issues.some((i) => i.level === 'neg') ? 'neg' : c.issues.length ? 'warn' : 'pos'}">
              ${c.issues.some((i) => i.level === 'neg') ? 'Melebihi Batas' : c.issues.length ? 'Perlu Perhatian' : 'Sesuai Juknis'}
            </span>
          </div>
          <div id="rkas-bullet"></div>
          <div class="panel-foot">
            <span>Tenggat Tahap I: <strong style="color:var(--navy-900)">31 Juli</strong> · Tahunan: <strong style="color:var(--navy-900)">31 Jan</strong></span>
            <span>Telat: <strong style="color:var(--negative)">−2% / −3% / −4%</strong> (Ps. 59)</span>
          </div>
        </article>

        <article class="panel span-6">
          <div class="panel-head">
            <div>
              <h2>Serapan Tertinggi (Realisasi + Komitmen)</h2>
              <div class="panel-sub">Navy = sudah dibayar · Sand = komitmen faktur hutang berjalan</div>
            </div>
          </div>
          <div id="rkas-plan-top"></div>
          <div class="panel-foot">
            <span>Rekening NPSN (Ps. 33): <strong style="color:${c.rekeningOk ? 'var(--positive)' : 'var(--muted)'}">${c.rekeningOk ? 'Sesuai' : 'Belum diisi'}</strong></span>
            <span>Tim BOS (Ps. 65): <strong style="color:${c.timComplete ? 'var(--positive)' : 'var(--muted)'}">${c.timComplete ? 'Lengkap (5 unsur)' : 'Belum lengkap'}</strong></span>
          </div>
        </article>
      </section>

      <!-- Complete 10-Component RKAS Table (Pasal 42 ayat 1 huruf a-i & l) -->
      <section class="panel section-gap" aria-label="Tabel rincian 10 komponen RKAS BOS Reguler">
        <div class="panel-head">
          <div>
            <h2>Rincian 10 Komponen Belanja BOS Reguler (Pasal 42)</h2>
            <div class="panel-sub">Sesuai Lampiran I ${J.regulation} · Klik "Atur Pagu" untuk menyesuaikan alokasi RKAS</div>
          </div>
          <span class="panel-meta">10 komponen SMP/SD/SMA</span>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Kode &amp; Komponen BOS</th>
                <th>Ketentuan Juknis</th>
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
                const shareOfAlloc = c.baseAlloc > 0 ? r.spent / c.baseAlloc : 0;
                let ruleBadge = '<span class="pill">Fleksibel</span>';
                if (r.minShare) {
                  const met = c.baseAlloc > 0 && shareOfAlloc >= r.minShare;
                  ruleBadge = `<span class="pill ${met ? 'pos' : 'warn'}">Wajib ≥ ${Math.round(r.minShare * 100)}%</span>`;
                } else if (r.isHonor) {
                  const exceeded = c.baseAlloc > 0 && shareOfAlloc > c.honorCap;
                  ruleBadge = `<span class="pill ${exceeded ? 'neg' : 'navy'}">Maks. ${honorCapPct}% (${statusLabel})</span>`;
                } else if (r.maxShare) {
                  const exceeded = c.baseAlloc > 0 && shareOfAlloc > r.maxShare;
                  ruleBadge = `<span class="pill ${exceeded ? 'neg' : 'navy'}">Maks. ${Math.round(r.maxShare * 100)}%</span>`;
                }
                return `
                  <tr>
                    <td>
                      <span class="cell-main"><span class="mono" style="color:var(--muted);margin-right:6px">${r.code}</span>${F.esc(r.name)}</span>
                      <span class="cell-sub">${F.esc(r.ruleNote)}</span>
                    </td>
                    <td>${ruleBadge}</td>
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

    // Render 4 regulatory bullet bars
    window.BOSCharts.bullet(root.querySelector('#rkas-bullet'), [
      { label: `Honor ${statusLabel} (07.12)`, value: c.honorShare, target: c.honorCap, isCap: true },
      { label: 'Sarpras Ringan (05.08)', value: c.sarprasShare, target: c.sarprasCap, isCap: true },
      { label: 'Perpustakaan (02.02)', value: c.perpusShare, target: c.perpusMin, isMin: true },
      { label: 'Serapan Tahap I (Ps.58)', value: c.tahap1RealisasiRatio, target: J.limits.tahap1MinRealisasi, isMin: true },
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
    root.querySelector('#rkas-juknis-guide')?.addEventListener('click', openJuknisGuideModal);
    root.querySelector('#rkas-add-expense')?.addEventListener('click', () => window.BOSModals.openTransactionModal(null, 'kredit'));
    root.querySelector('#rkas-export-csv')?.addEventListener('click', () => {
      F.exportCSV(
        `RKAS-BOS-${s.fiscalYear}.csv`,
        ['Kode', 'Komponen BOS (Permendikdasmen 8/2026)', 'Pagu RKAS (Rp)', 'Realisasi (Rp)', 'Komitmen Hutang (Rp)', 'Sisa Bebas (Rp)', 'Serapan (%)'],
        compData.rows.map((r) => [r.code, r.name, r.planned, r.spent, r.committed, r.remaining, (r.ratio * 100).toFixed(1)])
      );
      window.BOSModals.toast('Rekap Anggaran RKAS (.csv) berhasil diunduh.');
    });
    root.querySelectorAll('[data-edit-budget]').forEach((btn) => {
      btn.addEventListener('click', () => window.BOSModals.openBudgetModal(btn.dataset.editBudget));
    });
  }

  return { render, openJuknisGuideModal };
})();
