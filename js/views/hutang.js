// KasBOS — Hutang & Piutang Sekolah (Kewajiban Rekanan & Panjar / Klaim)
window.BOSViews = window.BOSViews || {};

window.BOSViews.hutang = (() => {
  const F = window.BOSFormat;
  const uiState = {
    tab: 'all', // 'all' | 'hutang' | 'piutang' | 'lewat' | 'lunas'
    query: '',
  };

  function statusPill(item, today) {
    if (item.status === 'lunas') return '<span class="pill pos">Lunas</span>';
    const due = F.dueLabel(item.dueDate, today);
    if (item.status === 'lewat') return `<span class="pill neg">${F.esc(due.text)}</span>`;
    if (item.status === 'segera') return `<span class="pill warn">${F.esc(due.text)}</span>`;
    return `<span class="pill">${F.esc(due.text)}</span>`;
  }

  function render(root) {
    const state = window.BOSStore.getState();
    const sum = window.BOSStore.getDebtSummary();

    const q = uiState.query.trim().toLowerCase();
    const searched = sum.items.filter((d) => {
      if (!q) return true;
      return `${d.code} ${d.counterparty} ${d.description} ${d.category}`.toLowerCase().includes(q);
    });

    const filtered = searched.filter((d) => {
      if (uiState.tab === 'hutang') return d.kind === 'hutang' && d.status !== 'lunas';
      if (uiState.tab === 'piutang') return d.kind === 'piutang' && d.status !== 'lunas';
      if (uiState.tab === 'lewat') return d.status === 'lewat';
      if (uiState.tab === 'lunas') return d.status === 'lunas';
      return true;
    });

    // Group active amounts by category for right chart
    const catMap = new Map();
    for (const d of sum.activeItems) {
      catMap.set(d.category, (catMap.get(d.category) || 0) + d.remaining);
    }
    const catRows = [...catMap.entries()]
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value);

    root.innerHTML = `
      <div class="title-row">
        <div class="title-left">
          <h1>Hutang &amp; Piutang Sekolah</h1>
          <p class="sub">
            Kontrol kewajiban ke rekanan SIPLah/vendor dan panjar kegiatan belum diselesaikan ·
            ${sum.overdueCount > 0 ? `<span class="finding-neg">${sum.overdueCount} item lewat tempo (${F.rp(sum.overdueAmount)})</span>` : 'Tidak ada tagihan lewat tempo'}
          </p>
        </div>
        <div class="title-actions">
          <button type="button" class="btn" id="dp-new-piutang">+ Catat Piutang</button>
          <button type="button" class="btn primary" id="dp-new-hutang">+ Catat Hutang</button>
        </div>
      </div>

      <!-- Divided 4-Cell KPI Strip -->
      <section class="kpis" aria-label="Ringkasan hutang dan piutang">
        <div class="kpi">
          <div class="kpi-label">Sisa Hutang Rekanan</div>
          <div class="kpi-value num">${F.rp(sum.totalHutangActive)}</div>
          <div class="kpi-note">${sum.countHutangActive} faktur aktif · tercatat sebagai komitmen RKAS</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Sisa Piutang &amp; Panjar</div>
          <div class="kpi-value num">${F.rp(sum.totalPiutangActive)}</div>
          <div class="kpi-note">${sum.countPiutangActive} tagihan aktif · uang muka &amp; retur vendor</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Lewat Jatuh Tempo</div>
          <div class="kpi-value num" style="color:${sum.overdueAmount > 0 ? 'var(--negative)' : 'var(--navy-900)'}">${F.rp(sum.overdueAmount)}</div>
          <div class="kpi-note">${sum.overdueCount > 0 ? `<span class="neg">${sum.overdueCount} item perlu segera diselesaikan</span>` : 'Semua tepat waktu'}</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Diselesaikan TA ${state.school.fiscalYear}</div>
          <div class="kpi-value num">${F.rp(sum.paidTotal)}</div>
          <div class="kpi-note"><span class="pos">${sum.paidCount} catatan lunas</span> · tersinkron ke BKU</div>
        </div>
      </section>

      <!-- 2-Column Analysis Row: Aging Bars (6 cols) + Category Breakdown (6 cols) -->
      <section class="grid section-gap" aria-label="Analisis umur dan kategori hutang piutang">
        <article class="panel span-6">
          <div class="panel-head">
            <div>
              <h2>Umur Jatuh Tempo (Aging)</h2>
              <div class="panel-sub">Total sisa aktif per rentang hari terhadap ${F.dateLong(state.today)}</div>
            </div>
            <span class="panel-meta num">${F.rp(sum.totalHutangActive + sum.totalPiutangActive)}</span>
          </div>
          <div class="chart-wrap" id="dp-aging-chart"></div>
          <div class="panel-foot">
            <span>Belum &amp; segera tempo: <strong class="num" style="color:var(--navy-900)">${F.rp(sum.aging.notDue + sum.aging.soon7)}</strong></span>
            <span>Lewat tempo: <strong class="num" style="color:${sum.overdueAmount > 0 ? 'var(--negative)' : 'var(--navy-900)'}">${F.rp(sum.overdueAmount)}</strong></span>
          </div>
        </article>

        <article class="panel span-6">
          <div class="panel-head">
            <div>
              <h2>Komposisi per Kategori Aktif</h2>
              <div class="panel-sub">Distribusi sisa hutang rekanan &amp; panjar yang belum lunas</div>
            </div>
            <span class="panel-meta">${sum.activeItems.length} aktif</span>
          </div>
          ${catRows.length ? '<div id="dp-cat-list"></div>' : '<div class="empty-box">Tidak ada saldo hutang atau piutang aktif.</div>'}
        </article>
      </section>

      <!-- Tabs & Table -->
      <section class="section-gap" aria-label="Daftar rincian hutang dan piutang">
        <div class="tabs" role="tablist">
          <button type="button" class="tab-btn" role="tab" data-dp-tab="all" aria-selected="${uiState.tab === 'all'}">
            Semua <span class="tab-count num">${searched.length}</span>
          </button>
          <button type="button" class="tab-btn" role="tab" data-dp-tab="hutang" aria-selected="${uiState.tab === 'hutang'}">
            Hutang Aktif <span class="tab-count num">${searched.filter((d) => d.kind === 'hutang' && d.status !== 'lunas').length}</span>
          </button>
          <button type="button" class="tab-btn" role="tab" data-dp-tab="piutang" aria-selected="${uiState.tab === 'piutang'}">
            Piutang &amp; Panjar <span class="tab-count num">${searched.filter((d) => d.kind === 'piutang' && d.status !== 'lunas').length}</span>
          </button>
          <button type="button" class="tab-btn" role="tab" data-dp-tab="lewat" aria-selected="${uiState.tab === 'lewat'}">
            Lewat Tempo <span class="tab-count num">${searched.filter((d) => d.status === 'lewat').length}</span>
          </button>
          <button type="button" class="tab-btn" role="tab" data-dp-tab="lunas" aria-selected="${uiState.tab === 'lunas'}">
            Lunas <span class="tab-count num">${searched.filter((d) => d.status === 'lunas').length}</span>
          </button>
        </div>

        <div class="filters-bar">
          <input type="search" class="input toolbar-ctrl" id="dp-search" style="min-width:240px;max-width:340px;flex:1" placeholder="Cari rekanan, kode dokumen, atau uraian..." value="${F.esc(uiState.query)}" />
          <span class="spacer"></span>
          <span class="stamp">Pelunasan otomatis tercatat di Buku Kas Umum (BKU)</span>
        </div>

        <div class="panel">
          ${filtered.length ? `
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Dokumen &amp; Pihak</th>
                    <th>Uraian &amp; Komponen</th>
                    <th>Jatuh Tempo</th>
                    <th>Pelunasan</th>
                    <th class="n">Sisa Nominal</th>
                    <th class="n">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  ${filtered.map((d) => {
                    const comp = window.BOSStore.getComponent(d.component);
                    const pctPaid = d.totalAmount > 0 ? Math.min(100, (d.paidAmount / d.totalAmount) * 100) : 0;
                    const isHutang = d.kind === 'hutang';
                    return `
                      <tr>
                        <td style="white-space:nowrap">
                          <span class="cell-main">${F.esc(d.counterparty)}</span>
                          <span class="cell-sub">
                            <span class="mono">${F.esc(d.code)}</span> · ${isHutang ? 'Hutang' : 'Piutang'}
                          </span>
                        </td>
                        <td>
                          <span class="cell-main">${F.esc(d.description)}</span>
                          <span class="cell-sub">${F.esc(d.category)} · ${F.esc(comp.short)}</span>
                        </td>
                        <td style="white-space:nowrap">
                          ${statusPill(d, state.today)}
                          <span class="cell-sub">${F.dateShort(d.dueDate)}</span>
                        </td>
                        <td style="white-space:nowrap">
                          <div style="display:flex;align-items:center;gap:8px">
                            <span class="mini-progress"><span class="mini-progress-fill" style="width:${pctPaid.toFixed(0)}%;background:${d.status === 'lunas' ? 'var(--positive)' : 'var(--navy-800)'}"></span></span>
                            <span class="num" style="font-size:12px;color:var(--muted)">${Math.round(pctPaid)}%</span>
                          </div>
                          <span class="cell-sub num">${F.rpCompact(d.paidAmount)} / ${F.rpCompact(d.totalAmount)}</span>
                        </td>
                        <td class="n num" style="font-weight:600;color:${d.status === 'lunas' ? 'var(--muted)' : 'var(--navy-900)'}">
                          ${F.rp(d.remaining)}
                          <span class="cell-sub">Total ${F.rpCompact(d.totalAmount)}</span>
                        </td>
                        <td class="n" style="white-space:nowrap">
                          ${d.status !== 'lunas'
                            ? `<button type="button" class="btn sm primary" data-settle-id="${d.id}">${isHutang ? 'Bayar' : 'Terima'}</button>`
                            : `<span style="font-size:12px;color:var(--muted)">Selesai</span>`}
                          <button type="button" class="text-action neg" data-delete-debt="${d.id}" style="margin-left:4px">Hapus</button>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          ` : `
            <div class="empty-box">
              <div>Tidak ada data hutang atau piutang pada kategori ini.</div>
            </div>
          `}
        </div>
      </section>
    `;

    // Render Aging Chart
    window.BOSCharts.bars(root.querySelector('#dp-aging-chart'), {
      labels: ['Belum Tempo', '≤ 7 Hari', 'Lewat 1–7 Hr', 'Lewat > 7 Hr'],
      values: [sum.aging.notDue, sum.aging.soon7, sum.aging.over1to7, sum.aging.over8plus],
      highlight: [0],
      dangerIndices: [2, 3],
      height: 214,
    });

    if (catRows.length) {
      window.BOSCharts.barList(
        root.querySelector('#dp-cat-list'),
        catRows,
        { total: sum.totalHutangActive + sum.totalPiutangActive }
      );
    }

    // Wire events
    root.querySelectorAll('[data-dp-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.tab = btn.dataset.dpTab;
        render(root);
      });
    });

    root.querySelector('#dp-search')?.addEventListener('input', (e) => {
      uiState.query = e.target.value;
      render(root);
      const inp = root.querySelector('#dp-search');
      if (inp) {
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
    });

    root.querySelector('#dp-new-hutang')?.addEventListener('click', () => window.BOSModals.openNewDebtModal('hutang'));
    root.querySelector('#dp-new-piutang')?.addEventListener('click', () => window.BOSModals.openNewDebtModal('piutang'));

    root.querySelectorAll('[data-settle-id]').forEach((btn) => {
      btn.addEventListener('click', () => window.BOSModals.openSettlementModal(btn.dataset.settleId));
    });

    root.querySelectorAll('[data-delete-debt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = state.debts.find((d) => d.id === btn.dataset.deleteDebt);
        if (item && confirm(`Hapus catatan ${item.code} (${item.counterparty})? Transaksi BKU yang sudah terbentuk tetap tersimpan.`)) {
          window.BOSStore.deleteDebt(item.id);
          window.BOSModals.toast(`Catatan ${item.code} dihapus.`);
        }
      });
    });
  }

  return { render };
})();
