// KasBOS — Dashboard View (Analisis Keuangan, Arus Debit/Kredit, RKAS & Hutang Piutang)
window.BOSViews = window.BOSViews || {};

window.BOSViews.dashboard = (() => {
  const F = window.BOSFormat;
  let selectedPeriod = 'all'; // 'all' | 'tahap1' | 'tahap2' | 'bulan'
  let chartMode = 'diverging'; // 'diverging' | 'balance' | 'ranking'
  let quickType = 'kredit'; // 'debit' | 'kredit' | 'hutang' | 'piutang'

  function addDaysIso(iso, days) {
    const d = new Date(iso + 'T00:00:00');
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }

  const QUICK_META = {
    debit: { label: 'Pemasukan', defaultDesc: 'Pemasukan kas cepat', defaultParty: 'Setoran / Penerimaan BOS', submit: 'Catat Pemasukan' },
    kredit: { label: 'Pengeluaran', defaultDesc: 'Pengeluaran belanja cepat', defaultParty: 'Belanja Operasional', submit: 'Catat Pengeluaran' },
    hutang: { label: 'Hutang', defaultDesc: 'Catatan hutang rekanan cepat', defaultParty: 'Rekanan / Vendor', submit: 'Catat Hutang' },
    piutang: { label: 'Piutang', defaultDesc: 'Catatan piutang / panjar cepat', defaultParty: 'Guru / Panitia Kegiatan', submit: 'Catat Piutang' },
  };

  function periodLabel(p) {
    if (p === 'tahap1') return 'Tahap 1 (Jan–Jun 2026)';
    if (p === 'tahap2') return 'Tahap 2 (Jul–Des 2026)';
    if (p === 'bulan') return 'Desember 2026';
    return 'TA 2026 Penuh';
  }

  function render(root) {
    const state = window.BOSStore.getState();
    const bal = window.BOSStore.getBalances();
    const periodTot = window.BOSStore.getPeriodTotals(selectedPeriod);
    const compData = window.BOSStore.getComponentBreakdown(selectedPeriod);
    const fullComp = window.BOSStore.getComponentBreakdown('all');
    const debtSum = window.BOSStore.getDebtSummary();
    const monthly = window.BOSStore.getMonthlyCashflow();

    // Compute dynamic finding sentence for the header
    const findingParts = [
      `Serapan anggaran TA 2026 mencapai <strong>${F.pct(fullComp.absorptionRatio, 1)}</strong> dari pagu ${F.rpCompact(fullComp.totalPlanned)}`,
    ];
    if (debtSum.overdueCount > 0) {
      findingParts.push(`<span class="finding-neg">${debtSum.overdueCount} tagihan lewat jatuh tempo (${F.rp(debtSum.overdueAmount)})</span>`);
    } else if (debtSum.soonCount > 0) {
      findingParts.push(`${debtSum.soonCount} tagihan jatuh tempo dalam 7 hari (${F.rp(debtSum.soonAmount)})`);
    } else {
      findingParts.push(`Seluruh kewajiban rekanan dalam batas tempo · saldo efektif ${F.rp(bal.netEffective)}`);
    }

    // Recent transactions for selected period (capped at 5 rows to balance with Debt Priority card)
    const ledgerFiltered = window.BOSStore.filterByPeriod(window.BOSStore.getLedgerAll(), selectedPeriod);
    const recentTxs = [...ledgerFiltered].reverse().slice(0, 5);

    // Priority active debts/receivables (capped at 5 rows)
    const priorityDebts = debtSum.activeItems.slice(0, 5);

    // Average monthly spend across active months (Jan..Dec)
    const activeMonths = monthly.kredit.filter((v) => v > 0).length || 1;
    const avgMonthlySpend = bal.totalKredit / activeMonths;
    const maxSpendIdx = monthly.kredit.indexOf(Math.max(...monthly.kredit));

    root.innerHTML = `
      <div class="title-row">
        <div class="title-left">
          <h1>Ringkasan Keuangan BOS</h1>
          <p class="sub">${findingParts.join(' · ')}</p>
        </div>
        <div class="title-actions">
          <div class="segmented" role="group" aria-label="Pilih periode analisis">
            <button type="button" data-period="all" aria-pressed="${selectedPeriod === 'all'}">TA 2026</button>
            <button type="button" data-period="tahap1" aria-pressed="${selectedPeriod === 'tahap1'}">Tahap 1</button>
            <button type="button" data-period="tahap2" aria-pressed="${selectedPeriod === 'tahap2'}">Tahap 2</button>
            <button type="button" data-period="bulan" aria-pressed="${selectedPeriod === 'bulan'}">Des 2026</button>
          </div>
          <button type="button" class="btn" id="dash-export-bku">Unduh BKU</button>
        </div>
      </div>

      <!-- Quick Entry Bar (Catat Cepat: Pemasukan, Pengeluaran, Hutang, Piutang) -->
      <section class="quick-entry-bar" aria-label="Catat cepat transaksi keuangan">
        <span class="quick-entry-label">Catat cepat</span>
        <div class="quick-type-group" role="group" aria-label="Pilih jenis catatan cepat">
          <button type="button" class="quick-type-btn" data-quick-type="debit" aria-pressed="${quickType === 'debit'}">Pemasukan</button>
          <button type="button" class="quick-type-btn" data-quick-type="kredit" aria-pressed="${quickType === 'kredit'}">Pengeluaran</button>
          <button type="button" class="quick-type-btn" data-quick-type="hutang" aria-pressed="${quickType === 'hutang'}">Hutang</button>
          <button type="button" class="quick-type-btn" data-quick-type="piutang" aria-pressed="${quickType === 'piutang'}">Piutang</button>
        </div>
        <form class="quick-entry-form" id="quick-entry-form">
          <div class="quick-money-wrap">
            <span class="quick-money-prefix">Rp</span>
            <input class="input num" id="quick-amount" name="amount" type="number" min="1" step="1" required placeholder="0" aria-label="Nominal rupiah" />
          </div>
          <input class="input quick-note-input" id="quick-note" name="note" type="text" placeholder="Keterangan singkat (opsional)" aria-label="Keterangan singkat" />
          <button type="submit" class="btn primary quick-submit-btn" id="quick-submit-btn">${QUICK_META[quickType].submit}</button>
        </form>
      </section>

      <!-- Row 1: Signature Dark Navy Treasury Card (4 cols) + Divided 3-Cell KPI Strip (8 cols) -->
      <section class="grid" aria-label="Ringkasan posisi kas dan arus dana">
        <div class="treasury-card span-4">
          <div>
            <div class="treasury-top">
              <span class="treasury-label">Saldo Kas BOS Tersedia</span>
              <span class="treasury-badge">Efektif ${F.rpCompact(bal.netEffective)}</span>
            </div>
            <div class="treasury-balance num">${F.rp(bal.totalCash)}</div>
          </div>
          <div class="treasury-splits">
            <div>
              <div class="treasury-split-label">Bank BJB Giro</div>
              <div class="treasury-split-val num">${F.rp(bal.bank)}</div>
            </div>
            <div>
              <div class="treasury-split-label">Kas Tunai Bendahara</div>
              <div class="treasury-split-val num">${F.rp(bal.tunai)}</div>
            </div>
          </div>
        </div>

        <div class="kpis span-8">
          <div class="kpi">
            <div class="kpi-label">Total Pemasukan (Debit)</div>
            <div class="kpi-value num">${F.rp(periodTot.debit)}</div>
            <div class="kpi-note">
              <span class="pos">+${periodTot.debitCount} transaksi</span> · ${periodLabel(selectedPeriod)}
              ${selectedPeriod === 'all' ? `<br/>SilPA awal TA: ${F.rp(bal.openingTotal)}` : ''}
            </div>
          </div>
          <div class="kpi">
            <div class="kpi-label">Total Pengeluaran (Kredit)</div>
            <div class="kpi-value num">${F.rp(periodTot.kredit)}</div>
            <div class="kpi-note">
              ${periodTot.kreditCount} belanja · <strong>${F.pct(selectedPeriod === 'all' ? fullComp.absorptionRatio : (fullComp.totalPlanned ? periodTot.kredit / fullComp.totalPlanned : 0), 1)}</strong> dari pagu RKAS
            </div>
          </div>
          <div class="kpi">
            <div class="kpi-label">Hutang Rekanan Aktif</div>
            <div class="kpi-value num">${F.rp(debtSum.totalHutangActive)}</div>
            <div class="kpi-note">
              ${debtSum.overdueCount > 0
                ? `<span class="neg">${debtSum.overdueCount} lewat tempo</span> · Piutang: ${F.rpCompact(debtSum.totalPiutangActive)}`
                : `Piutang aktif: ${F.rp(debtSum.totalPiutangActive)} (${debtSum.countPiutangActive} item)`}
            </div>
          </div>
        </div>
      </section>

      <!-- Row 2: Main Cashflow & Analysis Chart (8 cols) + RKAS Top 5 Utilization (4 cols) -->
      <section class="grid section-gap" aria-label="Analisis arus kas dan realisasi RKAS">
        <article class="panel span-8">
          <div class="chart-head">
            <div>
              <h2 id="dash-chart-title">${chartMode === 'diverging' ? 'Arus Kas Bulanan — Debit vs Kredit' : chartMode === 'balance' ? 'Pergerakan Saldo Kas BOS 2026' : 'Peringkat Belanja per Komponen BOS'}</h2>
              <div class="panel-sub">${chartMode === 'ranking' ? `Periode ${periodLabel(selectedPeriod)} · diurutkan dari nominal terbesar` : 'Seluruh transaksi masuk & keluar Jan–Des 2026 (Bank BJB + Tunai)'}</div>
            </div>
            <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
              <div class="chart-legend-slot" id="dash-chart-legend"></div>
              <div class="segmented" role="group" aria-label="Pilih tampilan grafik">
                <button type="button" data-chart-mode="diverging" aria-pressed="${chartMode === 'diverging'}">Debit / Kredit</button>
                <button type="button" data-chart-mode="balance" aria-pressed="${chartMode === 'balance'}">Saldo Kas</button>
                <button type="button" data-chart-mode="ranking" aria-pressed="${chartMode === 'ranking'}">Per Komponen</button>
              </div>
            </div>
          </div>

          <div class="chart-wrap" id="dash-main-chart"></div>

          <div class="panel-foot">
            <span>Rata-rata belanja: <strong class="num" style="color:var(--navy-900)">${F.rp(avgMonthlySpend)}/bln</strong></span>
            <span>Puncak belanja: <strong style="color:var(--navy-900)">${monthly.kredit[maxSpendIdx] > 0 ? `${F.MONTHS_LONG[maxSpendIdx]} (${F.rpCompact(monthly.kredit[maxSpendIdx])})` : '—'}</strong></span>
            <span>Pajak PPN/PPh tercatat: <strong class="num" style="color:var(--navy-900)">${F.rp(bal.totalTax)}</strong></span>
          </div>
        </article>

        <article class="panel span-4">
          <div class="panel-head">
            <div>
              <h2>Realisasi Pagu RKAS</h2>
              <div class="panel-sub">5 pos terbesar · Navy terpakai, Sand komitmen</div>
            </div>
          </div>
          <div id="dash-rkas-plan"></div>
          <div class="panel-foot">
            <span>Sisa pagu bebas: <strong class="num" style="color:var(--navy-900)">${F.rpCompact(fullComp.totalRemaining)}</strong></span>
            <a href="#anggaran" class="card-link">Semua 10 komponen</a>
          </div>
        </article>
      </section>

      <!-- Row 3: Priority Hutang & Piutang (5 cols) + Latest Transactions (7 cols), both capped at 5 rows -->
      <section class="grid section-gap" aria-label="Hutang piutang prioritas dan transaksi terakhir">
        <article class="panel span-5">
          <div class="panel-head">
            <div>
              <h2>Hutang &amp; Piutang Prioritas</h2>
              <div class="panel-sub">${debtSum.activeItems.length} catatan aktif · urut jatuh tempo terdekat</div>
            </div>
            <button type="button" class="btn sm" id="dash-add-debt">+ Catat</button>
          </div>

          ${priorityDebts.length ? `
            <div class="compact-list">
              ${priorityDebts.map((d) => {
                const due = F.dueLabel(d.dueDate, state.today);
                const isHutang = d.kind === 'hutang';
                return `
                  <div class="compact-row">
                    <div style="min-width:0">
                      <div class="compact-title">${F.esc(d.counterparty)}</div>
                      <div class="compact-meta">
                        <span class="pill ${isHutang ? 'navy' : 'pos'}">${isHutang ? 'Hutang' : 'Piutang'}</span>
                        <span class="${due.state === 'overdue' ? 'overdue-txt' : ''}">${F.esc(due.text)}</span>
                      </div>
                    </div>
                    <div class="compact-amt num">
                      ${F.rp(d.remaining)}
                      <span class="sub-kind">${F.esc(d.category)}</span>
                    </div>
                    <button type="button" class="btn sm" data-quick-settle="${d.id}">${isHutang ? 'Bayar' : 'Terima'}</button>
                  </div>
                `;
              }).join('')}
            </div>
          ` : `<div class="empty-box">Seluruh hutang rekanan dan piutang sekolah sudah lunas.</div>`}

          <div class="panel-foot">
            <span>Total aktif: <strong class="num" style="color:var(--navy-900)">${F.rp(debtSum.totalHutangActive + debtSum.totalPiutangActive)}</strong></span>
            <a href="#hutang-piutang" class="card-link">Kelola semua</a>
          </div>
        </article>

        <article class="panel span-7">
          <div class="panel-head">
            <div>
              <h2>Transaksi Kas Terbaru</h2>
              <div class="panel-sub">Menampilkan ${recentTxs.length} dari ${ledgerFiltered.length} transaksi (${periodLabel(selectedPeriod)})</div>
            </div>
            <button type="button" class="btn sm" id="dash-add-tx">+ Transaksi</button>
          </div>

          ${recentTxs.length ? `
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Tanggal &amp; Bukti</th>
                    <th>Uraian &amp; Komponen</th>
                    <th>Akun</th>
                    <th class="n">Nominal</th>
                  </tr>
                </thead>
                <tbody>
                  ${recentTxs.map((tx) => {
                    const comp = window.BOSStore.getComponent(tx.component);
                    const acc = window.BOSStore.getAccount(tx.account);
                    const isDebit = tx.type === 'debit';
                    return `
                      <tr class="clickable" data-edit-tx="${tx.id}">
                        <td style="white-space:nowrap">
                          <span class="cell-main">${F.dateShort(tx.date)}</span>
                          <span class="cell-sub mono">${F.esc(tx.code)}</span>
                        </td>
                        <td>
                          <span class="cell-main">${F.esc(tx.description)}</span>
                          <span class="cell-sub">${F.esc(tx.counterparty)} · ${F.esc(comp.short)}</span>
                        </td>
                        <td style="white-space:nowrap">
                          <span class="pill">${F.esc(acc.short)}</span>
                        </td>
                        <td class="n num ${isDebit ? 'amt-debit' : 'amt-kredit'}">
                          ${isDebit ? '+' : F.MINUS}${F.rp(tx.amount)}
                          <span class="cell-sub">${isDebit ? 'Debit' : 'Kredit'}</span>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          ` : `<div class="empty-box">Belum ada transaksi kas pada periode ${F.esc(periodLabel(selectedPeriod))}.</div>`}

          <div class="panel-foot">
            <span>Net arus kas periode: <strong class="num" style="color:${periodTot.net >= 0 ? 'var(--positive)' : 'var(--navy-900)'}">${F.rpSigned(periodTot.net, true)}</strong></span>
            <a href="#transaksi" class="card-link">Buka Buku Kas Umum</a>
          </div>
        </article>
      </section>
    `;

    // Render charts
    const chartEl = root.querySelector('#dash-main-chart');
    const legendSlot = root.querySelector('#dash-chart-legend');

    if (chartMode === 'diverging') {
      const annotations = [];
      if (monthly.debit[0] > 0) annotations.push({ at: 0, label: 'Cair Tahap 1' });
      if (monthly.debit[6] > 0) annotations.push({ at: 6, label: 'Cair Tahap 2' });
      window.BOSCharts.diverging(chartEl, {
        labels: monthly.labels,
        up: monthly.debit,
        down: monthly.kredit,
        above: 'Masuk (Debit)',
        below: 'Keluar (Kredit)',
        annotations,
        legendTarget: legendSlot,
        height: 236,
      });
    } else if (chartMode === 'balance') {
      window.BOSCharts.line(chartEl, {
        labels: monthly.labels,
        values: monthly.balance,
        name: 'Saldo Akhir Bulan',
        step: false,
        fill: true,
        legendTarget: legendSlot,
        height: 236,
      });
    } else {
      legendSlot.innerHTML = '';
      window.BOSCharts.barList(
        chartEl,
        compData.rows.slice(0, 6).map((r) => ({ label: `${r.code} · ${r.name}`, value: r.spent })),
        { total: compData.totalSpent || 1 }
      );
    }

    // RKAS Top 5 plan bars
    window.BOSCharts.plan(
      root.querySelector('#dash-rkas-plan'),
      fullComp.rows.slice(0, 5).map((r) => ({
        label: r.short,
        planned: r.planned,
        spent: r.spent,
        committed: r.committed,
      }))
    );

    // Wire Quick Entry bar
    root.querySelectorAll('[data-quick-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        quickType = btn.dataset.quickType;
        root.querySelectorAll('[data-quick-type]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.quickType === quickType)));
        const submitBtn = root.querySelector('#quick-submit-btn');
        if (submitBtn) submitBtn.textContent = QUICK_META[quickType].submit;
        root.querySelector('#quick-amount')?.focus();
      });
    });

    root.querySelector('#quick-entry-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const amtEl = root.querySelector('#quick-amount');
      const noteEl = root.querySelector('#quick-note');
      const amount = Math.round(Number(amtEl?.value || 0));
      if (!amount || amount <= 0) {
        amtEl?.focus();
        return;
      }
      const meta = QUICK_META[quickType];
      const desc = (noteEl?.value || '').trim() || meta.defaultDesc;

      if (quickType === 'debit' || quickType === 'kredit') {
        const tx = window.BOSStore.addTransaction({
          date: state.today,
          type: quickType,
          account: 'bank',
          component: quickType === 'debit' ? '00.00' : '06.05',
          counterparty: meta.defaultParty,
          description: desc,
          amount,
          tax: 0,
          notes: 'Dicatat melalui menu Catat Cepat Dashboard',
        });
        window.BOSModals.toast(`${meta.label} ${tx.code} (${F.rp(amount)}) berhasil dicatat.`);
      } else {
        const item = window.BOSStore.addDebt({
          kind: quickType,
          component: '06.05',
          counterparty: meta.defaultParty,
          category: quickType === 'hutang' ? 'Tagihan Rekanan' : 'Panjar Kegiatan',
          description: desc,
          issueDate: state.today,
          dueDate: addDaysIso(state.today, 14),
          totalAmount: amount,
          paidAmount: 0,
          notes: 'Dicatat melalui menu Catat Cepat Dashboard',
        });
        window.BOSModals.toast(`${meta.label} ${item.code} (${F.rp(amount)}) berhasil dicatat.`);
      }
    });

    // Wire interactions
    root.querySelectorAll('[data-period]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedPeriod = btn.dataset.period;
        render(root);
      });
    });

    root.querySelectorAll('[data-chart-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        chartMode = btn.dataset.chartMode;
        render(root);
      });
    });

    root.querySelector('#dash-add-tx')?.addEventListener('click', () => window.BOSModals.openTransactionModal());
    root.querySelector('#dash-add-debt')?.addEventListener('click', () => window.BOSModals.openNewDebtModal('hutang'));
    root.querySelector('#dash-export-bku')?.addEventListener('click', () => {
      const rows = ledgerFiltered.map((t) => [
        t.date,
        t.code,
        t.type === 'debit' ? 'Debit (Masuk)' : 'Kredit (Keluar)',
        window.BOSStore.getAccount(t.account).name,
        `${t.component} ${window.BOSStore.getComponent(t.component).name}`,
        t.counterparty,
        t.description,
        t.type === 'debit' ? t.amount : 0,
        t.type === 'kredit' ? t.amount : 0,
        t.tax || 0,
        t.runningBalance,
      ]);
      F.exportCSV(
        `BKU-BOS-${state.school.fiscalYear}-${selectedPeriod}.csv`,
        ['Tanggal', 'No Bukti', 'Jenis', 'Akun Kas', 'Komponen BOS', 'Rekanan/Sumber', 'Uraian', 'Debit (Rp)', 'Kredit (Rp)', 'Pajak (Rp)', 'Saldo Berjalan (Rp)'],
        rows
      );
      window.BOSModals.toast('Buku Kas Umum (.csv) berhasil diunduh.');
    });

    root.querySelectorAll('[data-quick-settle]').forEach((btn) => {
      btn.addEventListener('click', () => window.BOSModals.openSettlementModal(btn.dataset.quickSettle));
    });

    root.querySelectorAll('[data-edit-tx]').forEach((tr) => {
      tr.addEventListener('click', () => {
        const tx = state.transactions.find((t) => t.id === tr.dataset.editTx);
        if (tx) window.BOSModals.openTransactionModal(tx);
      });
    });
  }

  return { render };
})();
