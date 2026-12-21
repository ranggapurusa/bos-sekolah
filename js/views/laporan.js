// KasBOS — Laporan & SPJ Resmi (BKU, Rekap K7, Hutang Piutang, Rekonsiliasi Bank & Pajak)
window.BOSViews = window.BOSViews || {};

window.BOSViews.laporan = (() => {
  const F = window.BOSFormat;
  const repState = {
    kind: 'bku',    // 'bku' | 'k7' | 'hutang' | 'rekonsiliasi'
    period: 'all',  // 'all' | 'tahap1' | 'tahap2' | '2026-12' ...
  };

  function periodTitle(p, yr) {
    if (p === 'tahap1') return `Tahap 1 (Januari – Juni ${yr})`;
    if (p === 'tahap2') return `Tahap 2 (Juli – Desember ${yr})`;
    if (/^\d{4}-\d{2}$/.test(p)) {
      const m = Number(p.slice(5, 7)) - 1;
      return `${F.MONTHS_LONG[m]} ${yr}`;
    }
    return `Tahun Anggaran ${yr} (Januari – Desember)`;
  }

  function render(root) {
    const state = window.BOSStore.getState();
    const bal = window.BOSStore.getBalances();
    const ledgerAll = window.BOSStore.getLedgerAll();
    const periodRows = window.BOSStore.filterByPeriod(ledgerAll, repState.period);
    const compData = window.BOSStore.getComponentBreakdown(repState.period);
    const debtSum = window.BOSStore.getDebtSummary();

    const pDebit = periodRows.filter((t) => t.type === 'debit').reduce((s, t) => s + t.amount, 0);
    const pKredit = periodRows.filter((t) => t.type === 'kredit').reduce((s, t) => s + t.amount, 0);
    const pTax = periodRows.reduce((s, t) => s + (t.tax || 0), 0);

    // Compute opening balance for selected period
    let openingForPeriod = bal.openingTotal;
    if (periodRows.length > 0) {
      const first = periodRows[0];
      openingForPeriod = first.runningBalance - (first.type === 'debit' ? first.amount : -first.amount);
    }
    const closingForPeriod = openingForPeriod + pDebit - pKredit;

    // Bank & Cash period reconciliation
    const bankDebit = periodRows.filter((t) => t.account === 'bank' && t.type === 'debit').reduce((s, t) => s + t.amount, 0);
    const bankKredit = periodRows.filter((t) => t.account === 'bank' && t.type === 'kredit').reduce((s, t) => s + t.amount, 0);
    const tunaiDebit = periodRows.filter((t) => t.account === 'tunai' && t.type === 'debit').reduce((s, t) => s + t.amount, 0);
    const tunaiKredit = periodRows.filter((t) => t.account === 'tunai' && t.type === 'kredit').reduce((s, t) => s + t.amount, 0);

    const reportMeta = {
      bku: { title: 'Buku Kas Umum (BKU) — Format BOS-K3', subtitle: 'Catatan kronologis seluruh transaksi penerimaan (Debit) dan pengeluaran (Kredit)' },
      k7: { title: 'Rekapitulasi Realisasi Penggunaan Dana BOSP (Format K7)', subtitle: 'Perbandingan pagu RKAS terhadap realisasi belanja per 8 komponen standar' },
      hutang: { title: 'Daftar Kewajiban Hutang & Piutang Sekolah', subtitle: 'Rekapitulasi tagihan rekanan belum lunas dan uang muka kegiatan untuk audit akhir periode' },
      rekonsiliasi: { title: 'Berita Acara Rekonsiliasi Kas & Pajak BOSP', subtitle: 'Penutupan kas Bank BJB Giro, Kas Tunai Bendahara, serta pungutan PPN/PPh' },
    }[repState.kind];

    let bodyHtml = '';
    if (repState.kind === 'bku') {
      bodyHtml = `
        <div class="summary-strip" style="margin-bottom:18px">
          <div class="summary-cell"><div class="summary-label">Saldo Awal Periode</div><div class="summary-val num">${F.rp(openingForPeriod)}</div></div>
          <div class="summary-cell"><div class="summary-label">Jumlah Debit (Masuk)</div><div class="summary-val pos num">+${F.rp(pDebit)}</div></div>
          <div class="summary-cell"><div class="summary-label">Jumlah Kredit (Keluar)</div><div class="summary-val num">${F.rp(pKredit)}</div></div>
          <div class="summary-cell"><div class="summary-label">Saldo Akhir Periode</div><div class="summary-val num">${F.rp(closingForPeriod)}</div></div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>No. Bukti</th>
                <th>Uraian &amp; Rekanan</th>
                <th>Kode</th>
                <th class="n">Debit (Rp)</th>
                <th class="n">Kredit (Rp)</th>
                <th class="n">Saldo (Rp)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>—</td>
                <td class="mono">SALDO-AWAL</td>
                <td class="cell-main">Saldo awal periode ${F.esc(periodTitle(repState.period, state.school.fiscalYear))}</td>
                <td>—</td>
                <td class="n num amt-muted">—</td>
                <td class="n num amt-muted">—</td>
                <td class="n num" style="font-weight:600">${F.rp(openingForPeriod)}</td>
              </tr>
              ${periodRows.map((t) => `
                <tr>
                  <td style="white-space:nowrap">${F.dateShort(t.date)}</td>
                  <td class="mono" style="white-space:nowrap">${F.esc(t.code)}</td>
                  <td>
                    <span class="cell-main">${F.esc(t.description)}</span>
                    <span class="cell-sub">${F.esc(t.counterparty)} · ${window.BOSStore.getAccount(t.account).short}</span>
                  </td>
                  <td class="mono">${t.component}</td>
                  <td class="n num ${t.type === 'debit' ? 'amt-debit' : 'amt-muted'}">${t.type === 'debit' ? F.rp(t.amount) : '—'}</td>
                  <td class="n num ${t.type === 'kredit' ? 'amt-kredit' : 'amt-muted'}">${t.type === 'kredit' ? F.rp(t.amount) : '—'}</td>
                  <td class="n num" style="font-weight:500">${F.rp(t.runningBalance)}</td>
                </tr>
              `).join('')}
              <tr style="background:var(--sand-well);font-weight:600">
                <td colspan="4">Jumlah Penutupan Periode (${periodRows.length} transaksi)</td>
                <td class="n num amt-debit">${F.rp(pDebit)}</td>
                <td class="n num">${F.rp(pKredit)}</td>
                <td class="n num">${F.rp(closingForPeriod)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      `;
    } else if (repState.kind === 'k7') {
      bodyHtml = `
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Kode</th>
                <th>Komponen Penggunaan Dana BOSP</th>
                <th class="n">Pagu RKAS (Rp)</th>
                <th class="n">Realisasi Periode (Rp)</th>
                <th class="n">Komitmen Hutang (Rp)</th>
                <th class="n">Sisa Pagu (Rp)</th>
                <th class="n">Serapan</th>
              </tr>
            </thead>
            <tbody>
              ${compData.rows.map((r) => `
                <tr>
                  <td class="mono">${r.code}</td>
                  <td><span class="cell-main">${F.esc(r.name)}</span></td>
                  <td class="n num">${F.rp(r.planned)}</td>
                  <td class="n num" style="font-weight:600">${F.rp(r.spent)}</td>
                  <td class="n num">${r.committed > 0 ? F.rp(r.committed) : '—'}</td>
                  <td class="n num">${F.rp(r.remaining)}</td>
                  <td class="n num">${F.pct(r.ratio, 1)}</td>
                </tr>
              `).join('')}
              <tr style="background:var(--sand-well);font-weight:600">
                <td colspan="2">Total Realisasi 8 Komponen BOSP</td>
                <td class="n num">${F.rp(compData.totalPlanned)}</td>
                <td class="n num">${F.rp(compData.totalSpent)}</td>
                <td class="n num">${F.rp(compData.totalCommitted)}</td>
                <td class="n num">${F.rp(compData.totalRemaining)}</td>
                <td class="n num">${F.pct(compData.absorptionRatio, 1)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      `;
    } else if (repState.kind === 'hutang') {
      bodyHtml = `
        <div class="summary-strip" style="margin-bottom:18px">
          <div class="summary-cell"><div class="summary-label">Total Hutang Aktif</div><div class="summary-val num">${F.rp(debtSum.totalHutangActive)}</div></div>
          <div class="summary-cell"><div class="summary-label">Total Piutang Aktif</div><div class="summary-val num">${F.rp(debtSum.totalPiutangActive)}</div></div>
          <div class="summary-cell"><div class="summary-label">Nominal Lewat Tempo</div><div class="summary-val neg num">${F.rp(debtSum.overdueAmount)}</div></div>
          <div class="summary-cell"><div class="summary-label">Posisi Kas Bersih Efektif</div><div class="summary-val num">${F.rp(bal.netEffective)}</div></div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Kode</th>
                <th>Jenis</th>
                <th>Pihak / Rekanan</th>
                <th>Uraian</th>
                <th>Jatuh Tempo</th>
                <th class="n">Total (Rp)</th>
                <th class="n">Sisa (Rp)</th>
              </tr>
            </thead>
            <tbody>
              ${debtSum.items.map((d) => `
                <tr>
                  <td class="mono">${F.esc(d.code)}</td>
                  <td>${d.kind === 'hutang' ? 'Hutang' : 'Piutang'}</td>
                  <td class="cell-main">${F.esc(d.counterparty)}</td>
                  <td>${F.esc(d.description)}</td>
                  <td style="white-space:nowrap">${F.dateShort(d.dueDate)}</td>
                  <td class="n num">${F.rp(d.totalAmount)}</td>
                  <td class="n num" style="font-weight:600">${F.rp(d.remaining)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    } else {
      const taxRows = periodRows.filter((t) => (t.tax || 0) > 0);
      bodyHtml = `
        <div class="table-wrap" style="margin-bottom:22px">
          <table>
            <thead>
              <tr>
                <th>Akun Kas Sekolah</th>
                <th class="n">Saldo Awal TA (Rp)</th>
                <th class="n">Debit Periode (Rp)</th>
                <th class="n">Kredit Periode (Rp)</th>
                <th class="n">Saldo Akhir Saat Ini (Rp)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <span class="cell-main">${F.esc(state.school.bankName)}</span>
                  <span class="cell-sub mono">Rek. ${F.esc(state.school.bankAccount)}</span>
                </td>
                <td class="n num">${F.rp(bal.openingBank)}</td>
                <td class="n num amt-debit">+${F.rp(bankDebit)}</td>
                <td class="n num">${F.rp(bankKredit)}</td>
                <td class="n num" style="font-weight:600">${F.rp(bal.bank)}</td>
              </tr>
              <tr>
                <td>
                  <span class="cell-main">Kas Tunai Bendahara</span>
                  <span class="cell-sub">Brankas Operasional Sekolah</span>
                </td>
                <td class="n num">${F.rp(bal.openingTunai)}</td>
                <td class="n num amt-debit">+${F.rp(tunaiDebit)}</td>
                <td class="n num">${F.rp(tunaiKredit)}</td>
                <td class="n num" style="font-weight:600">${F.rp(bal.tunai)}</td>
              </tr>
              <tr style="background:var(--sand-well);font-weight:600">
                <td>Total Rekonsiliasi Kas BOS</td>
                <td class="n num">${F.rp(bal.openingTotal)}</td>
                <td class="n num amt-debit">+${F.rp(pDebit)}</td>
                <td class="n num">${F.rp(pKredit)}</td>
                <td class="n num">${F.rp(bal.totalCash)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <h3 style="font-size:14.5px;font-weight:600;color:var(--navy-900);margin-bottom:10px">Buku Pembantu Pajak (PPN / PPh 21 / PPh 23) — Total ${F.rp(pTax)}</h3>
        ${taxRows.length ? `
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>No. Bukti</th>
                  <th>Rekanan &amp; Uraian Belanja</th>
                  <th class="n">Nilai Belanja</th>
                  <th class="n">Pajak Disetor</th>
                </tr>
              </thead>
              <tbody>
                ${taxRows.map((t) => `
                  <tr>
                    <td>${F.dateShort(t.date)}</td>
                    <td class="mono">${F.esc(t.code)}</td>
                    <td>${F.esc(t.counterparty)} — ${F.esc(t.description)}</td>
                    <td class="n num">${F.rp(t.amount)}</td>
                    <td class="n num" style="font-weight:600">${F.rp(t.tax)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        ` : '<div class="empty-box">Tidak ada catatan pungutan pajak pada periode yang dipilih.</div>'}
      `;
    }

    root.innerHTML = `
      <div class="title-row">
        <div class="title-left">
          <h1>Laporan &amp; SPJ Keuangan BOS</h1>
          <p class="sub">Dokumen pertanggungjawaban resmi siap cetak (PDF) atau ekspor spreadsheet untuk pelaporan ARKAS</p>
        </div>
        <div class="title-actions">
          <button type="button" class="btn" id="rep-export-csv">Unduh CSV</button>
          <button type="button" class="btn primary" id="rep-print">Cetak / Simpan PDF</button>
        </div>
      </div>

      <div class="tabs" role="tablist">
        <button type="button" class="tab-btn" role="tab" data-rep-kind="bku" aria-selected="${repState.kind === 'bku'}">Buku Kas Umum (BKU)</button>
        <button type="button" class="tab-btn" role="tab" data-rep-kind="k7" aria-selected="${repState.kind === 'k7'}">Rekap Komponen (K7)</button>
        <button type="button" class="tab-btn" role="tab" data-rep-kind="hutang" aria-selected="${repState.kind === 'hutang'}">Hutang &amp; Piutang</button>
        <button type="button" class="tab-btn" role="tab" data-rep-kind="rekonsiliasi" aria-selected="${repState.kind === 'rekonsiliasi'}">Rekonsiliasi Bank &amp; Pajak</button>
      </div>

      <div class="filters-bar">
        <label for="rep-period" style="font-size:13px;color:var(--muted)">Periode laporan:</label>
        <select class="input toolbar-ctrl" id="rep-period">
          <option value="all" ${repState.period === 'all' ? 'selected' : ''}>TA ${state.school.fiscalYear} Penuh (Jan–Des)</option>
          <option value="tahap1" ${repState.period === 'tahap1' ? 'selected' : ''}>Tahap 1 (Jan–Jun ${state.school.fiscalYear})</option>
          <option value="tahap2" ${repState.period === 'tahap2' ? 'selected' : ''}>Tahap 2 (Jul–Des ${state.school.fiscalYear})</option>
          ${F.MONTHS_LONG.map((m, idx) => {
            const ym = `${state.school.fiscalYear}-${String(idx + 1).padStart(2, '0')}`;
            return `<option value="${ym}" ${repState.period === ym ? 'selected' : ''}>${m} ${state.school.fiscalYear}</option>`;
          }).join('')}
        </select>
        <span class="spacer"></span>
        <span class="stamp">Diperbarui ${F.dateLong(state.today)}</span>
      </div>

      <article class="report-sheet">
        <div class="report-letterhead">
          <div>
            <h2>${F.esc(reportMeta.title)}</h2>
            <p>${F.esc(reportMeta.subtitle)}</p>
          </div>
          <div class="report-meta-right">
            <strong>${F.esc(state.school.name)}</strong>
            <div>NPSN ${F.esc(state.school.npsn)} · ${F.esc(periodTitle(repState.period, state.school.fiscalYear))}</div>
            <div>${F.esc(state.school.address)}</div>
          </div>
        </div>

        ${bodyHtml}

        <div class="sign-block">
          <div class="sign-col">
            <div>Mengetahui,</div>
            <div>Kepala Sekolah</div>
            <div class="sign-space"></div>
            <div class="sign-name">${F.esc(state.school.principal)}</div>
            <div class="mono" style="margin-top:4px;font-size:12px">NIP. ${F.esc(state.school.principalNip)}</div>
          </div>
          <div class="sign-col">
            <div>Bandung, ${F.dateLong(state.today)}</div>
            <div>Bendahara BOSP</div>
            <div class="sign-space"></div>
            <div class="sign-name">${F.esc(state.school.treasurer)}</div>
            <div class="mono" style="margin-top:4px;font-size:12px">NIP. ${F.esc(state.school.treasurerNip)}</div>
          </div>
        </div>
      </article>
    `;

    // Wire events
    root.querySelectorAll('[data-rep-kind]').forEach((btn) => {
      btn.addEventListener('click', () => {
        repState.kind = btn.dataset.repKind;
        render(root);
      });
    });
    root.querySelector('#rep-period')?.addEventListener('change', (e) => {
      repState.period = e.target.value;
      render(root);
    });
    root.querySelector('#rep-print')?.addEventListener('click', () => window.print());
    root.querySelector('#rep-export-csv')?.addEventListener('click', () => {
      if (repState.kind === 'bku') {
        F.exportCSV(
          `SPJ-BKU-${repState.period}.csv`,
          ['Tanggal', 'No Bukti', 'Uraian', 'Rekanan', 'Komponen', 'Debit (Rp)', 'Kredit (Rp)', 'Saldo (Rp)'],
          periodRows.map((t) => [t.date, t.code, t.description, t.counterparty, t.component, t.type === 'debit' ? t.amount : 0, t.type === 'kredit' ? t.amount : 0, t.runningBalance])
        );
      } else if (repState.kind === 'k7') {
        F.exportCSV(
          `SPJ-K7-Komponen-${repState.period}.csv`,
          ['Kode', 'Komponen', 'Pagu RKAS', 'Realisasi', 'Komitmen', 'Sisa', 'Serapan (%)'],
          compData.rows.map((r) => [r.code, r.name, r.planned, r.spent, r.committed, r.remaining, (r.ratio * 100).toFixed(1)])
        );
      } else if (repState.kind === 'hutang') {
        F.exportCSV(
          `SPJ-Hutang-Piutang.csv`,
          ['Kode', 'Jenis', 'Pihak', 'Uraian', 'Jatuh Tempo', 'Total', 'Dibayar', 'Sisa'],
          debtSum.items.map((d) => [d.code, d.kind, d.counterparty, d.description, d.dueDate, d.totalAmount, d.paidAmount, d.remaining])
        );
      } else {
        F.exportCSV(
          `SPJ-Rekonsiliasi-Kas.csv`,
          ['Akun', 'Saldo Awal', 'Debit', 'Kredit', 'Saldo Akhir'],
          [
            [state.school.bankName, bal.openingBank, bankDebit, bankKredit, bal.bank],
            ['Kas Tunai Bendahara', bal.openingTunai, tunaiDebit, tunaiKredit, bal.tunai],
          ]
        );
      }
      window.BOSModals.toast('Berkas laporan (.csv) berhasil diunduh.');
    });
  }

  return { render };
})();
