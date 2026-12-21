// KasBOS — Laporan & SPJ Resmi (BKU, Rekap K7, Hutang Piutang, Rekonsiliasi Bank & Pajak, Format Usulan Kebutuhan)
window.BOSViews = window.BOSViews || {};

window.BOSViews.laporan = (() => {
  const F = window.BOSFormat;
  const makeEmptyRow = () => ({ name: '', unit: '', qty: '', price: '', note: '' });
  const makeEmptyRows = (count) => Array.from({ length: count }, makeEmptyRow);

  const repState = {
    kind: 'bku',    // 'bku' | 'k7' | 'hutang' | 'rekonsiliasi' | 'usulan'
    period: 'all',  // 'all' | 'tahap1' | 'tahap2' | '2026-12' ...
    usulan: {
      mode: 'blank',      // 'blank' | 'digital'
      rowCount: 10,
      includeKop: true,
      meta: {
        nomor: '',
        nama: '',
        jabatan: '',
        penerimaNama: '',
        penerimaJabatan: '',
        tanggal: '',
        dibutuhkan: '',
        komponen: '',
        kegiatan: '',
        sumber: 'BOS Reguler',
        prioritas: 'Rutin',
        urgensi: '',
      },
      rows: makeEmptyRows(10),
    },
    ba: {
      mode: 'blank',       // 'blank' | 'digital'
      activeId: null,      // saved BA id being viewed/edited
      rowCount: 8,
      includeKop: true,
      draft: {
        number: '',
        date: '',
        location: '',
        kegiatan: '',
        komponen: '',
        pemintaNama: '',
        pemintaJabatan: '',
        pemintaNip: '',
        penerimaNama: '',
        penerimaJabatan: '',
        penerimaNip: '',
        penyerahNama: '',
        notes: '',
        items: Array.from({ length: 8 }, () => ({ name: '', unit: '', qty: '', condition: 'Baik', note: '' })),
      },
    },
  };

  function ensureBaRows(count) {
    const arr = repState.ba.draft.items;
    while (arr.length < count) arr.push({ name: '', unit: '', qty: '', condition: 'Baik', note: '' });
    if (arr.length > count) arr.length = count;
  }

  function formatBytes(bytes) {
    const b = Number(bytes) || 0;
    if (b >= 1024 * 1024) return `${(b / (1024 * 1024)).toFixed(2)} MB`;
    if (b >= 1024) return `${Math.round(b / 1024)} KB`;
    return `${b} B`;
  }

  function buildBaSheet(state) {
    const baUi = repState.ba;
    const isBlank = baUi.mode === 'blank';
    const yr = state.school.fiscalYear;
    const d = baUi.draft;
    ensureBaRows(baUi.rowCount);

    const activeRecord = (state.beritaAcara || []).find((x) => x.id === baUi.activeId) || null;
    const expenseComponents = window.BOSData.COMPONENTS.filter((c) => !c.isIncome);

    const kopHtml = baUi.includeKop
      ? `
        <div class="report-letterhead" style="align-items:center">
          <div>
            <h2>${F.esc(state.school.name)}</h2>
            <p>NPSN ${F.esc(state.school.npsn)} · ${F.esc(state.school.address)}</p>
            <p>Pengelolaan Biaya Operasional Satuan Pendidikan (BOSP) TA ${yr}</p>
          </div>
          <div class="doc-code-box">
            <div class="doc-code-label">Berita Acara Serah Terima</div>
            <div class="doc-code-val">
              No.: ${isBlank
                ? '....... / BAST-BOS / ' + yr
                : (d.number ? `<strong style="color:var(--navy-900)" class="mono">${F.esc(d.number)}</strong>` : '<span class="blank-line" style="width:120px"></span>')}
            </div>
          </div>
        </div>
      `
      : `
        <div class="report-letterhead" style="align-items:center">
          <div style="flex:1">
            <h2>Nama Sekolah: <span class="blank-line" style="width:260px"></span></h2>
            <p>NPSN: <span class="blank-line" style="width:120px"></span> &nbsp; Alamat: <span class="blank-line" style="width:240px"></span></p>
          </div>
          <div class="doc-code-box">
            <div class="doc-code-label">Berita Acara Serah Terima</div>
            <div class="doc-code-val">No.: ....... / BAST-BOS / ${yr}</div>
          </div>
        </div>
      `;

    const fieldOrLine = (key, placeholder, type = 'text') => isBlank
      ? '<span class="blank-line"></span>'
      : `<input class="inline-input" type="${type}" data-ba-draft="${key}" placeholder="${F.esc(placeholder)}" value="${F.esc(d[key] || '')}" />`;

    const itemsRows = d.items.map((r, i) => {
      if (isBlank) {
        return `
          <tr>
            <td class="c num" style="width:42px;color:var(--muted)">${i + 1}</td>
            <td></td>
            <td style="width:76px"></td>
            <td class="c" style="width:66px"></td>
            <td class="c" style="width:118px"><span style="font-size:11px;color:var(--muted)">□ Baik &nbsp; □ Rusak</span></td>
            <td style="width:150px"></td>
          </tr>
        `;
      }
      return `
        <tr>
          <td class="c num" style="width:42px;color:var(--muted)">${i + 1}</td>
          <td><input class="inline-input" data-ba-row="${i}" data-field="name" placeholder="Nama barang / jasa &amp; spesifikasi" value="${F.esc(r.name)}" /></td>
          <td style="width:76px"><input class="inline-input" data-ba-row="${i}" data-field="unit" placeholder="Unit/Rim" value="${F.esc(r.unit)}" /></td>
          <td style="width:66px"><input class="inline-input n" type="number" min="0" step="any" data-ba-row="${i}" data-field="qty" placeholder="0" value="${F.esc(r.qty)}" /></td>
          <td style="width:118px">
            <select class="inline-input" data-ba-row="${i}" data-field="condition">
              <option value="Baik" ${r.condition === 'Baik' ? 'selected' : ''}>Baik / Lengkap</option>
              <option value="Cukup" ${r.condition === 'Cukup' ? 'selected' : ''}>Cukup</option>
              <option value="Rusak" ${r.condition === 'Rusak' ? 'selected' : ''}>Rusak / Retur</option>
            </select>
          </td>
          <td style="width:150px"><input class="inline-input" data-ba-row="${i}" data-field="note" placeholder="Keterangan" value="${F.esc(r.note)}" /></td>
        </tr>
      `;
    }).join('');

    const dateText = !isBlank && d.date ? F.dateLong(d.date) : '..............................';
    const locText = !isBlank && d.location ? F.esc(d.location) : '........................................';

    const sigBlock = `
      <div class="sign-block-4">
        <div class="sign-col">
          <div>Yang Meminta,</div>
          <div>Peminta Barang</div>
          <div class="sign-space"></div>
          ${!isBlank && d.pemintaNama
            ? `<div class="sign-name">${F.esc(d.pemintaNama)}</div><div style="margin-top:4px;font-size:11px">${F.esc(d.pemintaNip || d.pemintaJabatan || 'NIP. ....................')}</div>`
            : `<div class="sign-line-blank"></div><div style="margin-top:4px;font-size:11px">NIP. .........................</div>`}
        </div>
        <div class="sign-col">
          <div>Yang Menerima,</div>
          <div>Penerima Barang</div>
          <div class="sign-space"></div>
          ${!isBlank && d.penerimaNama
            ? `<div class="sign-name">${F.esc(d.penerimaNama)}</div><div style="margin-top:4px;font-size:11px">${F.esc(d.penerimaNip || d.penerimaJabatan || 'NIP. ....................')}</div>`
            : `<div class="sign-line-blank"></div><div style="margin-top:4px;font-size:11px">NIP. .........................</div>`}
        </div>
        <div class="sign-col">
          <div>Diverifikasi,</div>
          <div>Bendahara BOSP</div>
          <div class="sign-space"></div>
          ${baUi.includeKop
            ? `<div class="sign-name">${F.esc(state.school.treasurer)}</div><div class="mono" style="margin-top:4px;font-size:11px">${F.esc(state.school.treasurerNip)}</div>`
            : `<div class="sign-line-blank"></div><div style="margin-top:4px;font-size:11px">NIP. .........................</div>`}
        </div>
        <div class="sign-col">
          <div>Mengetahui,</div>
          <div>Kepala Sekolah</div>
          <div class="sign-space"></div>
          ${baUi.includeKop
            ? `<div class="sign-name">${F.esc(state.school.principal)}</div><div class="mono" style="margin-top:4px;font-size:11px">${F.esc(state.school.principalNip)}</div>`
            : `<div class="sign-line-blank"></div><div style="margin-top:4px;font-size:11px">NIP. .........................</div>`}
        </div>
      </div>
    `;

    // Saved BA List + Signed File Upload Panel (hidden on print)
    const savedList = state.beritaAcara || [];
    const listHtml = `
      <div class="ba-list-card no-print">
        <div class="ba-list-head">
          <h3>Arsip Berita Acara Tersimpan (${savedList.length})</h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn sm" id="ba-new-draft-btn">+ Draft Baru</button>
            <button type="button" class="btn sm primary" id="ba-save-btn">${activeRecord ? 'Perbarui Berita Acara' : 'Simpan Berita Acara'}</button>
          </div>
        </div>
        ${savedList.length ? `
          <div class="ba-items">
            ${savedList.map((item) => {
              const hasFile = Boolean(item.signedFile);
              return `
                <div class="ba-item-row${item.id === baUi.activeId ? ' active' : ''}">
                  <div class="ba-item-info">
                    <div class="ba-item-title">${F.esc(item.number)} — ${F.esc(item.kegiatan || 'Serah Terima Barang / Kebutuhan')}</div>
                    <div class="ba-item-meta">
                      <span>Peminta: <strong>${F.esc(item.pemintaNama || '—')}</strong></span>
                      <span>·</span>
                      <span>Penerima: <strong>${F.esc(item.penerimaNama || '—')}</strong></span>
                      <span>·</span>
                      <span>${F.dateShort(item.date)}</span>
                      <span class="pill ${hasFile ? 'pos' : 'warn'}">${hasFile ? 'BA Tertandatangani' : 'Belum Upload'}</span>
                    </div>
                  </div>
                  <div class="ba-item-actions">
                    <button type="button" class="btn sm" data-ba-load="${item.id}">Buka</button>
                    <label class="btn sm primary" style="cursor:pointer">
                      <span>${hasFile ? 'Ganti BA' : 'Upload BA'}</span>
                      <input type="file" accept="application/pdf,image/jpeg,image/png" data-ba-upload="${item.id}" hidden />
                    </label>
                    <button type="button" class="text-action neg" data-ba-delete="${item.id}">Hapus</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        ` : `<div style="font-size:13px;color:var(--muted)">Belum ada Berita Acara tersimpan. Isi data di bawah (atau klik <strong>Simpan &amp; Buat Berita Acara</strong> dari tab Usulan Kebutuhan) untuk mengarsipkan dan mengunggah salinan bertanda tangan.</div>`}
      </div>
    `;

    const uploadPanelHtml = activeRecord ? `
      <div class="ba-upload-panel no-print">
        <div class="ba-upload-row">
          <div>
            <div style="font-size:13.5px;font-weight:600;color:var(--navy-900)">Upload Berita Acara yang Sudah Ditandatangani</div>
            <div style="font-size:12px;color:var(--muted)">Dokumen: <span class="mono">${F.esc(activeRecord.number)}</span> · Format PDF, JPG, atau PNG (maks. 2 MB tersimpan di browser)</div>
          </div>
          <label class="btn primary sm" style="cursor:pointer">
            <span>${activeRecord.signedFile ? 'Ganti Berkas BA' : 'Pilih Berkas (PDF/Foto)'}</span>
            <input type="file" accept="application/pdf,image/jpeg,image/png" data-ba-upload="${activeRecord.id}" hidden />
          </label>
        </div>
        ${activeRecord.signedFile ? `
          <div class="ba-item-row">
            <div class="ba-item-info">
              <div class="ba-item-title">${F.esc(activeRecord.signedFile.name)}</div>
              <div class="ba-item-meta">
                <span class="pill pos">Terunggah</span>
                <span>${formatBytes(activeRecord.signedFile.size)}</span>
                <span>· Diunggah ${F.dateShort(activeRecord.signedFile.uploadedAt.slice(0, 10))}</span>
              </div>
            </div>
            <div class="ba-item-actions">
              <a class="btn sm" href="${activeRecord.signedFile.dataUrl}" download="${F.esc(activeRecord.signedFile.name)}">Unduh</a>
              <button type="button" class="text-action neg" id="ba-remove-file">Hapus Berkas</button>
            </div>
          </div>
          ${activeRecord.signedFile.type && activeRecord.signedFile.type.startsWith('image/')
            ? `<img class="ba-upload-preview" src="${activeRecord.signedFile.dataUrl}" alt="Pratinjau Berita Acara bertanda tangan" />`
            : ''}
        ` : `<div style="font-size:12.5px;color:var(--muted)">Belum ada berkas BA bertanda tangan yang diunggah untuk arsip ini.</div>`}
      </div>
    ` : '';

    return `
      ${listHtml}

      <article class="report-sheet" id="ba-print-sheet">
        ${kopHtml}

        <div class="proposal-title-center">
          <h3>Berita Acara Serah Terima Barang / Kebutuhan</h3>
          <p>Bukti Pemeriksaan dan Penyerahan Hasil Pengadaan BOS · Tahun Anggaran ${yr}</p>
        </div>

        <p class="ba-opening-text">
          Pada hari ini, tanggal <strong>${dateText}</strong>, bertempat di <strong>${locText}</strong>,
          telah dilaksanakan pemeriksaan dan serah terima barang/kebutuhan kegiatan sekolah dengan identitas pihak terkait sebagai berikut:
        </p>

        <div class="proposal-sec-title">A. Pihak Peminta &amp; Penerima Barang</div>
        <table class="proposal-meta-grid">
          <tbody>
            <tr>
              <td class="m-lbl">Nama Peminta</td>
              <td class="m-val">${fieldOrLine('pemintaNama', 'Nama orang yang meminta barang')}</td>
              <td class="m-lbl">Nama Penerima</td>
              <td class="m-val">${fieldOrLine('penerimaNama', 'Nama orang yang menerima barang')}</td>
            </tr>
            <tr>
              <td class="m-lbl">Jabatan / Unit</td>
              <td class="m-val">${fieldOrLine('pemintaJabatan', 'Contoh: Guru IPA / Wali Kelas')}</td>
              <td class="m-lbl">Jabatan / Unit</td>
              <td class="m-val">${fieldOrLine('penerimaJabatan', 'Contoh: Pengurus Barang / Tendik')}</td>
            </tr>
            <tr>
              <td class="m-lbl">NIP Peminta</td>
              <td class="m-val">${fieldOrLine('pemintaNip', 'NIP (bila ada)')}</td>
              <td class="m-lbl">NIP Penerima</td>
              <td class="m-val">${fieldOrLine('penerimaNip', 'NIP (bila ada)')}</td>
            </tr>
            <tr>
              <td class="m-lbl">Tanggal BAST</td>
              <td class="m-val">${fieldOrLine('date', '', 'date')}</td>
              <td class="m-lbl">Penyerah / Rekanan</td>
              <td class="m-val">${fieldOrLine('penyerahNama', 'Nama vendor / toko / bendahara')}</td>
            </tr>
            <tr>
              <td class="m-lbl">Program / Kegiatan</td>
              <td class="m-val">${fieldOrLine('kegiatan', 'Contoh: Pengadaan ATK & Praktikum')}</td>
              <td class="m-lbl">Komponen RKAS</td>
              <td class="m-val">
                ${isBlank ? '<span class="blank-line"></span>' : `
                  <select class="inline-input" data-ba-draft="komponen">
                    <option value="">— Pilih komponen BOS —</option>
                    ${expenseComponents.map((c) => `<option value="${c.code}" ${d.komponen === c.code ? 'selected' : ''}>${c.code} — ${F.esc(c.short)}</option>`).join('')}
                  </select>
                `}
              </td>
            </tr>
          </tbody>
        </table>

        <div class="proposal-sec-title">B. Rincian Barang / Jasa yang Diserahterimakan</div>
        <div class="table-wrap">
          <table class="proposal-items-table">
            <thead>
              <tr>
                <th style="width:42px">No</th>
                <th>Uraian Barang / Jasa &amp; Spesifikasi</th>
                <th style="width:76px">Satuan</th>
                <th style="width:66px">Jumlah</th>
                <th style="width:118px">Kondisi</th>
                <th style="width:150px">Keterangan</th>
              </tr>
            </thead>
            <tbody>
              ${itemsRows}
            </tbody>
          </table>
        </div>

        <div class="proposal-sec-title">C. Catatan Pemeriksaan</div>
        ${isBlank
          ? `<div class="ruled-notes-box"><div class="ruled-line"></div><div class="ruled-line"></div></div>`
          : `<div class="ruled-notes-box"><textarea rows="2" data-ba-draft="notes" placeholder="Catatan kondisi barang, nomor faktur SIPLah, atau kekurangan pengiriman bila ada...">${F.esc(d.notes || '')}</textarea></div>`}

        <p class="ba-opening-text" style="margin-top:12px">
          Demikian Berita Acara Serah Terima ini dibuat dengan sebenarnya untuk dipergunakan sebagaimana mestinya sebagai bagian dari arsip pertanggungjawaban keuangan BOS.
        </p>

        ${sigBlock}
      </article>

      ${uploadPanelHtml}
    `;
  }

  function ensureUsulanRows(count) {
    const arr = repState.usulan.rows;
    while (arr.length < count) arr.push(makeEmptyRow());
    if (arr.length > count) arr.length = count;
  }

  function rowSubtotal(r) {
    const q = Number(r.qty) || 0;
    const p = Number(r.price) || 0;
    return q > 0 && p > 0 ? Math.round(q * p) : 0;
  }

  function renderCheckbox(label, checked) {
    return `<span class="check-item"><span class="check-box${checked ? ' checked' : ''}" aria-hidden="true"></span><span>${F.esc(label)}</span></span>`;
  }

  function renderInteractiveCheck(group, label, currentVal) {
    const active = currentVal === label;
    return `<button type="button" class="check-item" data-usl-check="${group}" data-usl-val="${F.esc(label)}" style="background:none;border:0;padding:0;font:inherit"><span class="check-box${active ? ' checked' : ''}" aria-hidden="true"></span><span>${F.esc(label)}</span></button>`;
  }

  function buildUsulanSheet(state) {
    const u = repState.usulan;
    const isBlank = u.mode === 'blank';
    const yr = state.school.fiscalYear;
    ensureUsulanRows(u.rowCount);

    const totalEstimate = u.rows.reduce((s, r) => s + rowSubtotal(r), 0);
    const expenseComponents = window.BOSData.COMPONENTS.filter((c) => !c.isIncome);

    const kopHtml = u.includeKop
      ? `
        <div class="report-letterhead" style="align-items:center">
          <div>
            <h2>${F.esc(state.school.name)}</h2>
            <p>NPSN ${F.esc(state.school.npsn)} · ${F.esc(state.school.address)}</p>
            <p>Pengelolaan Biaya Operasional Satuan Pendidikan (BOSP) TA ${yr}</p>
          </div>
          <div class="doc-code-box">
            <div class="doc-code-label">Form USUL-BOS · TA ${yr}</div>
            <div class="doc-code-val">
              No.: ${isBlank
                ? '....... / USL-BOS / ....... / ' + yr
                : (u.meta.nomor ? `<strong style="color:var(--navy-900)" class="mono">${F.esc(u.meta.nomor)}</strong>` : '<span class="blank-line" style="width:120px"></span>')}
            </div>
          </div>
        </div>
      `
      : `
        <div class="report-letterhead" style="align-items:center">
          <div style="flex:1">
            <h2>Nama Sekolah: <span class="blank-line" style="width:260px"></span></h2>
            <p>NPSN: <span class="blank-line" style="width:120px"></span> &nbsp; Alamat: <span class="blank-line" style="width:240px"></span></p>
          </div>
          <div class="doc-code-box">
            <div class="doc-code-label">Form USUL-BOS · TA ${yr}</div>
            <div class="doc-code-val">No.: ....... / USL-BOS / ....... / ${yr}</div>
          </div>
        </div>
      `;

    const metaCell = (key, placeholder, type = 'text') => {
      if (isBlank) return '<span class="blank-line"></span>';
      return `<input class="inline-input" type="${type}" data-usl-meta="${key}" placeholder="${F.esc(placeholder)}" value="${F.esc(u.meta[key] || '')}" />`;
    };

    const komponenCell = isBlank
      ? '<span class="blank-line"></span>'
      : `<select class="inline-input" data-usl-meta="komponen">
          <option value="">— Pilih komponen BOS —</option>
          ${expenseComponents.map((c) => `<option value="${c.code}" ${u.meta.komponen === c.code ? 'selected' : ''}>${c.code} — ${F.esc(c.short)}</option>`).join('')}
        </select>`;

    const sumberHtml = isBlank
      ? `<div class="check-row">${renderCheckbox('BOS Reguler', false)}${renderCheckbox('BOS Kinerja', false)}${renderCheckbox('BOS Afirmasi', false)}${renderCheckbox('SilPA', false)}</div>`
      : `<div class="check-row">${renderInteractiveCheck('sumber', 'BOS Reguler', u.meta.sumber)}${renderInteractiveCheck('sumber', 'BOS Kinerja', u.meta.sumber)}${renderInteractiveCheck('sumber', 'BOS Afirmasi', u.meta.sumber)}${renderInteractiveCheck('sumber', 'SilPA', u.meta.sumber)}</div>`;

    const prioritasHtml = isBlank
      ? `<div class="check-row">${renderCheckbox('Rutin', false)}${renderCheckbox('Mendesak', false)}${renderCheckbox('Prioritas', false)}</div>`
      : `<div class="check-row">${renderInteractiveCheck('prioritas', 'Rutin', u.meta.prioritas)}${renderInteractiveCheck('prioritas', 'Mendesak', u.meta.prioritas)}${renderInteractiveCheck('prioritas', 'Prioritas', u.meta.prioritas)}</div>`;

    const rowsHtml = u.rows.map((r, i) => {
      if (isBlank) {
        return `
          <tr>
            <td class="c num" style="width:42px;color:var(--muted)">${i + 1}</td>
            <td></td>
            <td style="width:76px"></td>
            <td class="c" style="width:62px"></td>
            <td class="n" style="width:122px"></td>
            <td class="n" style="width:130px"></td>
            <td style="width:126px"></td>
          </tr>
        `;
      }
      const sub = rowSubtotal(r);
      return `
        <tr>
          <td class="c num" style="width:42px;color:var(--muted)">${i + 1}</td>
          <td><input class="inline-input" data-usl-row="${i}" data-field="name" placeholder="Nama barang / jasa &amp; spesifikasi" value="${F.esc(r.name)}" /></td>
          <td style="width:76px"><input class="inline-input" data-usl-row="${i}" data-field="unit" placeholder="Rim/Unit" value="${F.esc(r.unit)}" /></td>
          <td style="width:66px"><input class="inline-input n" type="number" min="0" step="any" data-usl-row="${i}" data-field="qty" placeholder="0" value="${F.esc(r.qty)}" /></td>
          <td style="width:122px"><input class="inline-input n" type="number" min="0" step="100" data-usl-row="${i}" data-field="price" placeholder="0" value="${F.esc(r.price)}" /></td>
          <td class="n num" data-usl-subtotal="${i}" style="width:130px;font-weight:500;color:var(--navy-900)">${sub > 0 ? F.rp(sub) : '—'}</td>
          <td style="width:126px"><input class="inline-input" data-usl-row="${i}" data-field="note" placeholder="Catatan" value="${F.esc(r.note)}" /></td>
        </tr>
      `;
    }).join('');

    const urgensiHtml = isBlank
      ? `<div class="ruled-notes-box"><div class="ruled-line"></div><div class="ruled-line"></div><div class="ruled-line"></div></div>`
      : `<div class="ruled-notes-box"><textarea rows="3" data-usl-meta="urgensi" placeholder="Tuliskan latar belakang kebutuhan, sasaran kegiatan, atau alasan urgensi pengadaan...">${F.esc(u.meta.urgensi || '')}</textarea></div>`;

    const sigTreasurer = u.includeKop
      ? `<div class="sign-name">${F.esc(state.school.treasurer)}</div><div class="mono" style="margin-top:4px;font-size:11.5px">NIP. ${F.esc(state.school.treasurerNip)}</div>`
      : `<div class="sign-line-blank"></div><div style="margin-top:4px;font-size:11.5px">NIP. ..................................</div>`;

    const sigPrincipal = u.includeKop
      ? `<div class="sign-name">${F.esc(state.school.principal)}</div><div class="mono" style="margin-top:4px;font-size:11.5px">NIP. ${F.esc(state.school.principalNip)}</div>`
      : `<div class="sign-line-blank"></div><div style="margin-top:4px;font-size:11.5px">NIP. ..................................</div>`;

    return `
      <article class="report-sheet" id="proposal-print-sheet">
        ${kopHtml}

        <div class="proposal-title-center">
          <h3>Formulir Pengusulan Kebutuhan Barang / Jasa</h3>
          <p>Pengajuan Rencana Belanja Biaya Operasional Sekolah (BOS) · Tahun Anggaran ${yr}</p>
        </div>

        <div class="proposal-sec-title">A. Identitas Pengusul, Penerima &amp; Kegiatan</div>
        <table class="proposal-meta-grid">
          <tbody>
            <tr>
              <td class="m-lbl">Peminta Barang</td>
              <td class="m-val">${metaCell('nama', 'Nama orang yang meminta barang')}</td>
              <td class="m-lbl">Tanggal Usulan</td>
              <td class="m-val">${metaCell('tanggal', '', 'date')}</td>
            </tr>
            <tr>
              <td class="m-lbl">Jabatan Peminta</td>
              <td class="m-val">${metaCell('jabatan', 'Contoh: Wali Kelas VII / Ka. Lab IPA')}</td>
              <td class="m-lbl">Tgl. Dibutuhkan</td>
              <td class="m-val">${metaCell('dibutuhkan', '', 'date')}</td>
            </tr>
            <tr>
              <td class="m-lbl">Penerima Barang</td>
              <td class="m-val">${metaCell('penerimaNama', 'Nama orang yang menerima barang')}</td>
              <td class="m-lbl">Jabatan Penerima</td>
              <td class="m-val">${metaCell('penerimaJabatan', 'Contoh: Pengurus Barang / Staf TU')}</td>
            </tr>
            <tr>
              <td class="m-lbl">Program / Kegiatan</td>
              <td class="m-val">${metaCell('kegiatan', 'Contoh: Praktikum IPA Semester Genap')}</td>
              <td class="m-lbl">Komponen RKAS</td>
              <td class="m-val">${komponenCell}</td>
            </tr>
            <tr>
              <td class="m-lbl">Sumber Dana</td>
              <td class="m-val">${sumberHtml}</td>
              <td class="m-lbl">Sifat Kebutuhan</td>
              <td class="m-val">${prioritasHtml}</td>
            </tr>
          </tbody>
        </table>

        <div class="proposal-sec-title">B. Rincian Kebutuhan Barang / Jasa</div>
        <div class="table-wrap">
          <table class="proposal-items-table">
            <thead>
              <tr>
                <th style="width:42px">No</th>
                <th>Uraian Barang / Jasa &amp; Spesifikasi</th>
                <th style="width:76px">Satuan</th>
                <th style="width:66px">Vol.</th>
                <th style="width:122px">Harga Satuan (Rp)</th>
                <th style="width:130px">Jumlah Harga (Rp)</th>
                <th style="width:126px">Keterangan</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
              <tr class="proposal-total-row">
                <td colspan="5" class="n">TOTAL ESTIMASI BIAYA USULAN (Rp)</td>
                <td class="n num" id="usl-grand-total">${isBlank ? '' : (totalEstimate > 0 ? F.rp(totalEstimate) : 'Rp0')}</td>
                <td></td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="terbilang-strip">
          <strong>Terbilang:</strong>
          <span class="terbilang-fill"></span>
          <span>rupiah</span>
        </div>

        <div class="proposal-sec-title">C. Dasar / Urgensi Pengusulan</div>
        ${urgensiHtml}

        <div class="proposal-sec-title">D. Verifikasi Bendahara &amp; Persetujuan Kepala Sekolah</div>
        <div class="verify-grid">
          <div class="verify-box">
            <div class="verify-box-title">Verifikasi Ketersediaan Anggaran (Bendahara)</div>
            <div class="check-row">
              ${renderCheckbox('Tersedia di RKAS', false)}
              ${renderCheckbox('Perlu Pergeseran', false)}
              ${renderCheckbox('Ditunda', false)}
            </div>
            <div class="verify-line"><span>Kode Rekening / Pos:</span><span class="fill"></span></div>
            <div class="verify-line"><span>Sisa Pagu Tersedia: Rp</span><span class="fill"></span></div>
          </div>
          <div class="verify-box">
            <div class="verify-box-title">Keputusan Persetujuan (Kepala Sekolah)</div>
            <div class="check-row">
              ${renderCheckbox('Disetujui', false)}
              ${renderCheckbox('Bersyarat', false)}
              ${renderCheckbox('Ditolak', false)}
            </div>
            <div class="verify-line"><span>Catatan:</span><span class="fill"></span></div>
            <div class="verify-line"><span class="fill"></span></div>
          </div>
        </div>

        <div class="sign-block-4">
          <div class="sign-col">
            <div>Diajukan oleh,</div>
            <div>Peminta Barang</div>
            <div class="sign-space"></div>
            ${!isBlank && u.meta.nama
              ? `<div class="sign-name">${F.esc(u.meta.nama)}</div><div style="margin-top:4px;font-size:11px">${F.esc(u.meta.jabatan || 'NIP. ....................')}</div>`
              : `<div class="sign-line-blank"></div><div style="margin-top:4px;font-size:11px">NIP. .........................</div>`}
          </div>
          <div class="sign-col">
            <div>Diterima oleh,</div>
            <div>Penerima Barang</div>
            <div class="sign-space"></div>
            ${!isBlank && u.meta.penerimaNama
              ? `<div class="sign-name">${F.esc(u.meta.penerimaNama)}</div><div style="margin-top:4px;font-size:11px">${F.esc(u.meta.penerimaJabatan || 'NIP. ....................')}</div>`
              : `<div class="sign-line-blank"></div><div style="margin-top:4px;font-size:11px">NIP. .........................</div>`}
          </div>
          <div class="sign-col">
            <div>Diverifikasi oleh,</div>
            <div>Bendahara BOSP</div>
            <div class="sign-space"></div>
            ${sigTreasurer}
          </div>
          <div class="sign-col">
            <div>Menyetujui,</div>
            <div>Kepala Sekolah</div>
            <div class="sign-space"></div>
            ${sigPrincipal}
          </div>
        </div>

        <div class="proposal-foot-note">
          <div class="check-row" style="font-size:11.5px;color:var(--muted)">
            <strong style="color:var(--navy-900)">Lampiran:</strong>
            ${renderCheckbox('Proposal / RAB', false)}
            ${renderCheckbox('Foto kondisi awal', false)}
            ${renderCheckbox('Referensi harga / SIPLah', false)}
            <span>Lainnya: ........................</span>
          </div>
          <span>Acuan Permendikdasmen No. 8 Tahun 2026 (Ps. 42 &amp; Ps. 66) · USUL-BOS-${yr}</span>
        </div>
      </article>
    `;
  }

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
      k7: { title: 'Rekapitulasi Realisasi Penggunaan Dana BOSP (Format K7)', subtitle: 'Perbandingan pagu RKAS terhadap realisasi belanja per 10 komponen BOS Reguler (Permendikdasmen No. 8 Tahun 2026)' },
      hutang: { title: 'Daftar Kewajiban Hutang & Piutang Sekolah', subtitle: 'Rekapitulasi tagihan rekanan belum lunas dan uang muka kegiatan untuk audit akhir periode' },
      rekonsiliasi: { title: 'Berita Acara Rekonsiliasi Kas & Pajak BOSP', subtitle: 'Penutupan kas Bank BJB Giro, Kas Tunai Bendahara, serta pungutan PPN/PPh' },
      usulan: { title: 'Format Pengusulan Kebutuhan Barang / Jasa', subtitle: 'Formulir pengajuan kosong siap cetak atau isi digital' },
      ba: { title: 'Berita Acara Serah Terima (BAST)', subtitle: 'Dokumen serah terima antara peminta & penerima barang beserta arsip upload bertanda tangan' },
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
                <td colspan="2">Total Realisasi 10 Komponen BOS Reguler</td>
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
        <button type="button" class="tab-btn" role="tab" data-rep-kind="usulan" aria-selected="${repState.kind === 'usulan'}">Usulan Kebutuhan</button>
        <button type="button" class="tab-btn" role="tab" data-rep-kind="ba" aria-selected="${repState.kind === 'ba'}">Berita Acara (BAST)</button>
      </div>

      ${repState.kind === 'usulan' ? `
        <div class="filters-bar">
          <div class="segmented" role="group" aria-label="Pilih mode formulir">
            <button type="button" data-usl-mode="blank" aria-pressed="${repState.usulan.mode === 'blank'}">Format Kosong (Cetak)</button>
            <button type="button" data-usl-mode="digital" aria-pressed="${repState.usulan.mode === 'digital'}">Isi Digital</button>
          </div>
          <select class="input toolbar-ctrl" id="usl-row-count" aria-label="Jumlah baris barang">
            ${[8, 10, 12, 15].map((n) => `<option value="${n}" ${repState.usulan.rowCount === n ? 'selected' : ''}>${n} baris rincian</option>`).join('')}
          </select>
          <label class="check-item" style="font-size:13px;color:var(--muted)">
            <input type="checkbox" id="usl-include-kop" ${repState.usulan.includeKop ? 'checked' : ''} />
            <span>Sertakan kop &amp; pejabat sekolah</span>
          </label>
          <span class="spacer"></span>
          ${repState.usulan.mode === 'digital' ? '<button type="button" class="btn sm" id="usl-clear-btn">Kosongkan Form</button>' : ''}
          <button type="button" class="btn sm" id="usl-copy-link">Salin Link /usulan</button>
          <button type="button" class="btn sm primary" id="usl-make-ba">Buat Berita Acara</button>
        </div>

        ${buildUsulanSheet(state)}
      ` : repState.kind === 'ba' ? `
        <div class="filters-bar">
          <div class="segmented" role="group" aria-label="Pilih mode Berita Acara">
            <button type="button" data-ba-mode="blank" aria-pressed="${repState.ba.mode === 'blank'}">Format Kosong (Cetak)</button>
            <button type="button" data-ba-mode="digital" aria-pressed="${repState.ba.mode === 'digital'}">Isi Digital</button>
          </div>
          <select class="input toolbar-ctrl" id="ba-row-count" aria-label="Jumlah baris barang BA">
            ${[6, 8, 10, 12].map((n) => `<option value="${n}" ${repState.ba.rowCount === n ? 'selected' : ''}>${n} baris barang</option>`).join('')}
          </select>
          <label class="check-item" style="font-size:13px;color:var(--muted)">
            <input type="checkbox" id="ba-include-kop" ${repState.ba.includeKop ? 'checked' : ''} />
            <span>Sertakan kop &amp; pejabat sekolah</span>
          </label>
          <span class="spacer"></span>
          <span class="stamp">Siap cetak A4 &amp; upload salinan bertanda tangan</span>
        </div>

        ${buildBaSheet(state)}
      ` : `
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
      `}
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

    // Wire Usulan Kebutuhan controls
    root.querySelectorAll('[data-usl-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        repState.usulan.mode = btn.dataset.uslMode;
        render(root);
      });
    });
    root.querySelector('#usl-row-count')?.addEventListener('change', (e) => {
      repState.usulan.rowCount = Number(e.target.value) || 10;
      ensureUsulanRows(repState.usulan.rowCount);
      render(root);
    });
    root.querySelector('#usl-include-kop')?.addEventListener('change', (e) => {
      repState.usulan.includeKop = e.target.checked;
      render(root);
    });
    root.querySelector('#usl-clear-btn')?.addEventListener('click', () => {
      if (confirm('Kosongkan seluruh isian formulir usulan kebutuhan?')) {
        repState.usulan.meta = {
          nomor: '', nama: '', jabatan: '', penerimaNama: '', penerimaJabatan: '', tanggal: '', dibutuhkan: '',
          komponen: '', kegiatan: '', sumber: 'BOS Reguler', prioritas: 'Rutin', urgensi: '',
        };
        repState.usulan.rows = makeEmptyRows(repState.usulan.rowCount);
        render(root);
      }
    });
    root.querySelector('#usl-copy-link')?.addEventListener('click', async () => {
      const shareUrl = `${location.origin}/usulan`;
      try {
        await navigator.clipboard.writeText(shareUrl);
        window.BOSModals.toast(`Link disalin: ${shareUrl}`);
      } catch {
        prompt('Salin tautan formulir Usulan Kebutuhan:', shareUrl);
      }
    });
    root.querySelector('#usl-make-ba')?.addEventListener('click', () => {
      const u = repState.usulan;
      const filledItems = u.rows
        .filter((r) => (r.name || '').trim() || (r.qty || '').trim())
        .map((r) => ({ name: r.name, unit: r.unit, qty: r.qty, condition: 'Baik', note: r.note }));
      repState.ba.mode = 'digital';
      repState.ba.activeId = null;
      repState.ba.rowCount = Math.max(8, filledItems.length);
      repState.ba.draft = {
        number: window.BOSStore.nextBaCode(),
        date: u.meta.dibutuhkan || state.today,
        location: state.school.address,
        kegiatan: u.meta.kegiatan || '',
        komponen: u.meta.komponen || '',
        pemintaNama: u.meta.nama || '',
        pemintaJabatan: u.meta.jabatan || '',
        pemintaNip: '',
        penerimaNama: u.meta.penerimaNama || '',
        penerimaJabatan: u.meta.penerimaJabatan || '',
        penerimaNip: '',
        penyerahNama: '',
        notes: u.meta.urgensi || '',
        items: filledItems.length ? filledItems : Array.from({ length: 8 }, () => ({ name: '', unit: '', qty: '', condition: 'Baik', note: '' })),
      };
      ensureBaRows(repState.ba.rowCount);
      repState.kind = 'ba';
      render(root);
      window.BOSModals.toast('Data usulan disalin ke draft Berita Acara. Silakan lengkapi & simpan.');
    });

    // Wire Berita Acara (BAST) controls & signed file upload
    root.querySelectorAll('[data-ba-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        repState.ba.mode = btn.dataset.baMode;
        render(root);
      });
    });
    root.querySelector('#ba-row-count')?.addEventListener('change', (e) => {
      repState.ba.rowCount = Number(e.target.value) || 8;
      ensureBaRows(repState.ba.rowCount);
      render(root);
    });
    root.querySelector('#ba-include-kop')?.addEventListener('change', (e) => {
      repState.ba.includeKop = e.target.checked;
      render(root);
    });
    root.querySelector('#ba-new-draft-btn')?.addEventListener('click', () => {
      repState.ba.activeId = null;
      repState.ba.mode = 'digital';
      repState.ba.draft = {
        number: window.BOSStore.nextBaCode(),
        date: state.today,
        location: state.school.address,
        kegiatan: '',
        komponen: '',
        pemintaNama: '',
        pemintaJabatan: '',
        pemintaNip: '',
        penerimaNama: '',
        penerimaJabatan: '',
        penerimaNip: '',
        penyerahNama: '',
        notes: '',
        items: Array.from({ length: repState.ba.rowCount }, () => ({ name: '', unit: '', qty: '', condition: 'Baik', note: '' })),
      };
      render(root);
    });
    root.querySelector('#ba-save-btn')?.addEventListener('click', () => {
      const d = repState.ba.draft;
      if (repState.ba.activeId) {
        window.BOSStore.updateBeritaAcara(repState.ba.activeId, { ...d, items: d.items.map((r) => ({ ...r })) });
        window.BOSModals.toast(`Berita Acara ${d.number || ''} diperbarui.`);
      } else {
        const created = window.BOSStore.addBeritaAcara(d);
        repState.ba.activeId = created.id;
        repState.ba.draft.number = created.number;
        window.BOSModals.toast(`Berita Acara ${created.number} disimpan. Anda dapat mengunggah salinan bertanda tangan.`);
      }
      render(root);
    });
    root.querySelectorAll('[data-ba-load]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = (state.beritaAcara || []).find((x) => x.id === btn.dataset.baLoad);
        if (!item) return;
        repState.ba.activeId = item.id;
        repState.ba.mode = 'digital';
        repState.ba.rowCount = Math.max(8, (item.items || []).length);
        repState.ba.draft = {
          number: item.number || '',
          date: item.date || '',
          location: item.location || '',
          kegiatan: item.kegiatan || '',
          komponen: item.komponen || '',
          pemintaNama: item.pemintaNama || '',
          pemintaJabatan: item.pemintaJabatan || '',
          pemintaNip: item.pemintaNip || '',
          penerimaNama: item.penerimaNama || '',
          penerimaJabatan: item.penerimaJabatan || '',
          penerimaNip: item.penerimaNip || '',
          penyerahNama: item.penyerahNama || '',
          notes: item.notes || '',
          items: (item.items || []).map((r) => ({ ...r })),
        };
        ensureBaRows(repState.ba.rowCount);
        render(root);
      });
    });
    root.querySelectorAll('[data-ba-delete]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = (state.beritaAcara || []).find((x) => x.id === btn.dataset.baDelete);
        if (item && confirm(`Hapus Berita Acara ${item.number}?`)) {
          if (repState.ba.activeId === item.id) repState.ba.activeId = null;
          window.BOSStore.deleteBeritaAcara(item.id);
          window.BOSModals.toast(`Berita Acara ${item.number} dihapus.`);
        }
      });
    });
    root.querySelectorAll('[data-ba-draft]').forEach((el) => {
      const evt = el.tagName === 'SELECT' ? 'change' : 'input';
      el.addEventListener(evt, () => {
        repState.ba.draft[el.dataset.baDraft] = el.value;
      });
    });
    root.querySelectorAll('[data-ba-row]').forEach((el) => {
      const evt = el.tagName === 'SELECT' ? 'change' : 'input';
      el.addEventListener(evt, () => {
        const idx = Number(el.dataset.baRow);
        repState.ba.draft.items[idx][el.dataset.field] = el.value;
      });
    });
    root.querySelectorAll('[data-ba-upload]').forEach((inp) => {
      inp.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        const targetId = inp.dataset.baUpload;
        if (!file || !targetId) return;
        if (file.size > 2 * 1024 * 1024) {
          alert('Ukuran berkas maksimal 2 MB agar dapat disimpan secara lokal di browser.');
          e.target.value = '';
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          window.BOSStore.attachBeritaAcaraFile(targetId, {
            name: file.name,
            type: file.type,
            size: file.size,
            dataUrl: String(reader.result),
            uploadedAt: new Date().toISOString(),
          });
          repState.ba.activeId = targetId;
          window.BOSModals.toast(`Berita Acara bertanda tangan "${file.name}" berhasil diunggah.`);
        };
        reader.readAsDataURL(file);
      });
    });
    root.querySelector('#ba-remove-file')?.addEventListener('click', () => {
      if (repState.ba.activeId && confirm('Hapus berkas Berita Acara bertanda tangan dari arsip ini?')) {
        window.BOSStore.removeBeritaAcaraFile(repState.ba.activeId);
        window.BOSModals.toast('Berkas BA bertanda tangan dihapus.');
      }
    });
    root.querySelectorAll('[data-usl-meta]').forEach((el) => {
      const evt = el.tagName === 'SELECT' ? 'change' : 'input';
      el.addEventListener(evt, () => {
        repState.usulan.meta[el.dataset.uslMeta] = el.value;
      });
    });
    root.querySelectorAll('[data-usl-check]').forEach((btn) => {
      btn.addEventListener('click', () => {
        repState.usulan.meta[btn.dataset.uslCheck] = btn.dataset.uslVal;
        render(root);
      });
    });
    root.querySelectorAll('[data-usl-row]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const idx = Number(inp.dataset.uslRow);
        const field = inp.dataset.field;
        repState.usulan.rows[idx][field] = inp.value;
        const sub = rowSubtotal(repState.usulan.rows[idx]);
        const subCell = root.querySelector(`[data-usl-subtotal="${idx}"]`);
        if (subCell) subCell.textContent = sub > 0 ? F.rp(sub) : '—';
        const total = repState.usulan.rows.reduce((s, r) => s + rowSubtotal(r), 0);
        const totalCell = root.querySelector('#usl-grand-total');
        if (totalCell) totalCell.textContent = total > 0 ? F.rp(total) : 'Rp0';
      });
    });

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
      } else if (repState.kind === 'usulan') {
        const rows = repState.usulan.rows.map((r, i) => [
          i + 1,
          r.name || '',
          r.unit || '',
          r.qty || '',
          r.price || '',
          rowSubtotal(r) || '',
          r.note || '',
        ]);
        F.exportCSV(
          `Format-Usulan-Kebutuhan-BOS-${state.school.fiscalYear}.csv`,
          ['No', 'Uraian Barang/Jasa & Spesifikasi', 'Satuan', 'Volume', 'Harga Satuan (Rp)', 'Jumlah Harga (Rp)', 'Keterangan'],
          rows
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

  function buildUsulanReceiptSheet(state, saved) {
    const yr = state.school.fiscalYear;
    const comp = saved.komponen ? window.BOSStore.getComponent(saved.komponen) : null;
    const items = saved.items || [];
    const total = items.reduce((s, r) => s + rowSubtotal(r), 0);

    return `
      <article class="report-sheet" id="proposal-receipt-sheet">
        <div class="report-letterhead" style="align-items:center">
          <div>
            <h2>${F.esc(state.school.name)}</h2>
            <p>${state.school.npsn ? `NPSN ${F.esc(state.school.npsn)} · ` : ''}${F.esc(state.school.address || '')}</p>
            <p>Pengelolaan Biaya Operasional Satuan Pendidikan (BOSP) TA ${yr}</p>
          </div>
          <div class="doc-code-box">
            <div class="doc-code-label">Arsip Usulan · TA ${yr}</div>
            <div class="doc-code-val"><strong class="mono" style="color:var(--navy-900)">${F.esc(saved.nomor)}</strong></div>
          </div>
        </div>

        <div class="proposal-title-center">
          <h3>Formulir Pengusulan Kebutuhan Barang / Jasa</h3>
          <p>Bukti Arsip Pengajuan Digital · Tahun Anggaran ${yr}</p>
        </div>

        <div class="proposal-sec-title">A. Identitas Pengusul, Penerima &amp; Kegiatan</div>
        <table class="proposal-meta-grid">
          <tbody>
            <tr>
              <td class="m-lbl">Peminta Barang</td>
              <td class="m-val"><strong>${F.esc(saved.nama || '—')}</strong></td>
              <td class="m-lbl">Tanggal Usulan</td>
              <td class="m-val">${F.dateLong(saved.tanggal)}</td>
            </tr>
            <tr>
              <td class="m-lbl">Jabatan Peminta</td>
              <td class="m-val">${F.esc(saved.jabatan || '—')}</td>
              <td class="m-lbl">Tgl. Dibutuhkan</td>
              <td class="m-val">${saved.dibutuhkan ? F.dateLong(saved.dibutuhkan) : '—'}</td>
            </tr>
            <tr>
              <td class="m-lbl">Penerima Barang</td>
              <td class="m-val"><strong>${F.esc(saved.penerimaNama || '—')}</strong></td>
              <td class="m-lbl">Jabatan Penerima</td>
              <td class="m-val">${F.esc(saved.penerimaJabatan || '—')}</td>
            </tr>
            <tr>
              <td class="m-lbl">Program / Kegiatan</td>
              <td class="m-val">${F.esc(saved.kegiatan || '—')}</td>
              <td class="m-lbl">Komponen RKAS</td>
              <td class="m-val">${comp ? `${comp.code} — ${F.esc(comp.short)}` : '—'}</td>
            </tr>
            <tr>
              <td class="m-lbl">Sumber Dana</td>
              <td class="m-val">${F.esc(saved.sumber || 'BOSP Reguler')}</td>
              <td class="m-lbl">Sifat Kebutuhan</td>
              <td class="m-val">${F.esc(saved.prioritas || 'Rutin')}</td>
            </tr>
          </tbody>
        </table>

        <div class="proposal-sec-title">B. Rincian Kebutuhan Barang / Jasa (${items.length} item)</div>
        <div class="table-wrap">
          <table class="proposal-items-table">
            <thead>
              <tr>
                <th style="width:42px">No</th>
                <th>Uraian Barang / Jasa &amp; Spesifikasi</th>
                <th style="width:76px">Satuan</th>
                <th style="width:66px">Vol.</th>
                <th style="width:122px">Harga Satuan (Rp)</th>
                <th style="width:130px">Jumlah Harga (Rp)</th>
                <th style="width:126px">Keterangan</th>
              </tr>
            </thead>
            <tbody>
              ${items.length ? items.map((r, i) => `
                <tr>
                  <td class="c num">${i + 1}</td>
                  <td>${F.esc(r.name || '—')}</td>
                  <td class="c">${F.esc(r.unit || '—')}</td>
                  <td class="c num">${F.esc(r.qty || '0')}</td>
                  <td class="n num">${F.rp(r.price || 0)}</td>
                  <td class="n num" style="font-weight:600">${F.rp(rowSubtotal(r))}</td>
                  <td>${F.esc(r.note || '')}</td>
                </tr>
              `).join('') : '<tr><td colspan="7" class="c" style="color:var(--muted)">Tidak ada rincian barang.</td></tr>'}
              <tr class="proposal-total-row">
                <td colspan="5" class="n">TOTAL ESTIMASI BIAYA USULAN (Rp)</td>
                <td class="n num">${F.rp(total)}</td>
                <td></td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="proposal-sec-title">C. Dasar / Urgensi Pengusulan</div>
        <div class="ruled-notes-box" style="padding:10px 12px;font-size:12.5px;min-height:48px">
          ${F.esc(saved.urgensi || '—')}
        </div>

        <div class="proposal-sec-title">D. Verifikasi Bendahara &amp; Persetujuan Kepala Sekolah</div>
        <div class="verify-grid">
          <div class="verify-box">
            <div class="verify-box-title">Verifikasi Ketersediaan Anggaran (Bendahara)</div>
            <div class="check-row">
              ${renderCheckbox('Tersedia di RKAS', false)}
              ${renderCheckbox('Perlu Pergeseran', false)}
              ${renderCheckbox('Ditunda', false)}
            </div>
            <div class="verify-line"><span>Kode Rekening / Pos:</span><span class="fill"></span></div>
            <div class="verify-line"><span>Sisa Pagu Tersedia: Rp</span><span class="fill"></span></div>
          </div>
          <div class="verify-box">
            <div class="verify-box-title">Keputusan Persetujuan (Kepala Sekolah)</div>
            <div class="check-row">
              ${renderCheckbox('Disetujui', false)}
              ${renderCheckbox('Bersyarat', false)}
              ${renderCheckbox('Ditolak', false)}
            </div>
            <div class="verify-line"><span>Catatan:</span><span class="fill"></span></div>
            <div class="verify-line"><span class="fill"></span></div>
          </div>
        </div>

        <div class="sign-block-4">
          <div class="sign-col">
            <div>Diajukan oleh,</div>
            <div>Peminta Barang</div>
            <div class="sign-space"></div>
            ${saved.nama
              ? `<div class="sign-name">${F.esc(saved.nama)}</div><div style="margin-top:4px;font-size:11px">${F.esc(saved.jabatan || 'NIP. ....................')}</div>`
              : `<div class="sign-line-blank"></div><div style="margin-top:4px;font-size:11px">NIP. .........................</div>`}
          </div>
          <div class="sign-col">
            <div>Diterima oleh,</div>
            <div>Penerima Barang</div>
            <div class="sign-space"></div>
            ${saved.penerimaNama
              ? `<div class="sign-name">${F.esc(saved.penerimaNama)}</div><div style="margin-top:4px;font-size:11px">${F.esc(saved.penerimaJabatan || 'NIP. ....................')}</div>`
              : `<div class="sign-line-blank"></div><div style="margin-top:4px;font-size:11px">NIP. .........................</div>`}
          </div>
          <div class="sign-col">
            <div>Diverifikasi oleh,</div>
            <div>Bendahara BOSP</div>
            <div class="sign-space"></div>
            ${state.school.treasurer
              ? `<div class="sign-name">${F.esc(state.school.treasurer)}</div><div class="mono" style="margin-top:4px;font-size:11px">NIP. ${F.esc(state.school.treasurerNip)}</div>`
              : `<div class="sign-line-blank"></div><div style="margin-top:4px;font-size:11px">NIP. .........................</div>`}
          </div>
          <div class="sign-col">
            <div>Menyetujui,</div>
            <div>Kepala Sekolah</div>
            <div class="sign-space"></div>
            ${state.school.principal
              ? `<div class="sign-name">${F.esc(state.school.principal)}</div><div class="mono" style="margin-top:4px;font-size:11px">NIP. ${F.esc(state.school.principalNip)}</div>`
              : `<div class="sign-line-blank"></div><div style="margin-top:4px;font-size:11px">NIP. .........................</div>`}
          </div>
        </div>
      </article>
    `;
  }

  let isSubmittingUsulan = false;

  function renderUsulanStandalone(root) {
    const state = window.BOSStore.getState();
    // If just submitted, show crisp confirmation + ready-to-print A4 PDF archive receipt!
    if (repState.usulan.lastSaved) {
      const saved = repState.usulan.lastSaved;
      const online = saved._syncedOnline;
      root.innerHTML = `
        <div class="title-row no-print">
          <div class="title-left">
            <h1>Usulan Berhasil Disimpan</h1>
            <p class="sub">
              Nomor <strong class="mono">${F.esc(saved.nomor)}</strong> ·
              ${online ? '<span style="color:var(--positive);font-weight:600">Terkirim online ke Supabase</span>' : '<span style="color:var(--warning);font-weight:600">Tersimpan lokal (offline)</span>'}
              · Total estimasi <strong>${F.rp(saved.totalAmount)}</strong>
            </p>
          </div>
          <div class="title-actions">
            <button type="button" class="btn" id="usl-receipt-new">Isi Usulan Baru</button>
            <button type="button" class="btn" id="usl-receipt-csv">Unduh CSV</button>
            <button type="button" class="btn primary" id="usl-receipt-print">Cetak / Simpan PDF</button>
          </div>
        </div>

        <div class="notice-strip ok no-print">
          <span>Arsip pengajuan Anda siap di bawah ini. Klik <strong>Cetak / Simpan PDF</strong> (pilih tujuan <em>"Save as PDF"</em>) untuk menyimpan salinan printout.</span>
          <a href="/hasil-usulan" class="card-link">Lihat Hasil Usulan</a>
        </div>

        ${buildUsulanReceiptSheet(state, saved)}
      `;

      root.querySelector('#usl-receipt-print')?.addEventListener('click', () => window.print());
      root.querySelector('#usl-receipt-new')?.addEventListener('click', () => {
        repState.usulan.lastSaved = null;
        renderUsulanStandalone(root);
      });
      root.querySelector('#usl-receipt-csv')?.addEventListener('click', () => {
        F.exportCSV(
          `Arsip-${saved.nomor.replace(/\//g, '-')}.csv`,
          ['No', 'Uraian Barang/Jasa & Spesifikasi', 'Satuan', 'Volume', 'Harga Satuan (Rp)', 'Jumlah Harga (Rp)', 'Keterangan'],
          (saved.items || []).map((r, i) => [i + 1, r.name || '', r.unit || '', r.qty || '', r.price || '', rowSubtotal(r) || '', r.note || ''])
        );
        window.BOSModals.toast('Arsip usulan (.csv) berhasil diunduh.');
      });
      return;
    }

    // Standalone /usulan link is always Digital-only with > 10 item rows by default
    repState.usulan.mode = 'digital';
    if (repState.usulan.rowCount < 12) {
      repState.usulan.rowCount = 12;
      ensureUsulanRows(12);
    }

    root.innerHTML = `
      <div class="title-row no-print">
        <div class="title-left">
          <h1>Formulir Usulan Kebutuhan</h1>
          <p class="sub">${F.esc(state.school.name)} · Isi kebutuhan barang/jasa secara digital, lalu kirim untuk langsung mendapatkan arsip PDF</p>
        </div>
        <div class="title-actions">
          <a href="/hasil-usulan" class="btn" id="usl-standalone-results">Hasil Usulan</a>
          <button type="button" class="btn" id="usl-standalone-copy">Salin Link</button>
          <button type="button" class="btn" id="usl-standalone-csv">Unduh CSV</button>
          <button type="button" class="btn" id="usl-standalone-print">Cetak / PDF</button>
          <button type="button" class="btn primary" id="usl-standalone-submit">Kirim Usulan</button>
        </div>
      </div>

      <div class="filters-bar no-print">
        <select class="input toolbar-ctrl" id="usl-row-count" aria-label="Jumlah baris barang">
          ${[12, 15, 20, 25].map((n) => `<option value="${n}" ${repState.usulan.rowCount === n ? 'selected' : ''}>${n} baris rincian</option>`).join('')}
        </select>
        <button type="button" class="btn sm" id="usl-add-row">+ Tambah Baris</button>
        <label class="check-item" style="font-size:13px;color:var(--muted)">
          <input type="checkbox" id="usl-include-kop" ${repState.usulan.includeKop ? 'checked' : ''} />
          <span>Sertakan kop &amp; pejabat sekolah</span>
        </label>
        <span class="spacer"></span>
        <button type="button" class="btn sm" id="usl-clear-btn">Kosongkan Form</button>
        <span class="stamp">Siap cetak kertas A4 portrait</span>
      </div>

      ${buildUsulanSheet(state)}

      <div class="no-print" style="display:flex;justify-content:flex-end;gap:10px;margin-top:16px">
        <a href="/hasil-usulan" class="btn">Lihat Hasil Usulan</a>
        <button type="button" class="btn primary" id="usl-bottom-submit">Kirim Usulan</button>
      </div>
    `;

    const submitUsulan = async () => {
      if (isSubmittingUsulan) return;
      const u = repState.usulan;
      const nonEmpty = u.rows.filter((r) => (r.name || '').trim() || Number(r.qty) > 0 || Number(r.price) > 0);
      if (!u.meta.nama.trim() && nonEmpty.length === 0) {
        window.BOSModals.toast('Isi minimal Nama Peminta Barang atau 1 baris rincian kebutuhan.');
        return;
      }

      isSubmittingUsulan = true;
      root.querySelectorAll('#usl-standalone-submit, #usl-bottom-submit').forEach((b) => {
        b.disabled = true;
        b.textContent = 'Mengirim…';
      });

      const saved = window.BOSStore.addUsulan({
        ...u.meta,
        tanggal: u.meta.tanggal || state.today,
        items: nonEmpty,
      });

      let syncedOnline = false;
      if (saved._cloudPromise) {
        try {
          await saved._cloudPromise;
          syncedOnline = true;
          window.BOSModals.toast(`Usulan ${saved.nomor} terkirim online! Silakan cetak / simpan PDF arsip.`);
        } catch {
          window.BOSModals.toast(`Usulan ${saved.nomor} tersimpan lokal (gagal terhubung online).`);
        }
      } else {
        window.BOSModals.toast(`Usulan ${saved.nomor} tersimpan.`);
      }

      // Reset draft form and display printable PDF archive receipt
      repState.usulan.meta = {
        nomor: '', nama: '', jabatan: '', penerimaNama: '', penerimaJabatan: '', tanggal: '', dibutuhkan: '',
        komponen: '', kegiatan: '', sumber: 'BOS Reguler', prioritas: 'Rutin', urgensi: '',
      };
      repState.usulan.rows = makeEmptyRows(repState.usulan.rowCount);
      repState.usulan.lastSaved = { ...saved, _syncedOnline: syncedOnline };
      isSubmittingUsulan = false;
      renderUsulanStandalone(root);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    root.querySelector('#usl-standalone-submit')?.addEventListener('click', submitUsulan);
    root.querySelector('#usl-bottom-submit')?.addEventListener('click', submitUsulan);
    root.querySelector('#usl-standalone-print')?.addEventListener('click', () => window.print());
    root.querySelector('#usl-standalone-copy')?.addEventListener('click', async () => {
      const shareUrl = `${location.origin}/usulan`;
      try {
        await navigator.clipboard.writeText(shareUrl);
        window.BOSModals.toast(`Link disalin: ${shareUrl}`);
      } catch {
        prompt('Salin tautan formulir Usulan Kebutuhan:', shareUrl);
      }
    });
    root.querySelector('#usl-standalone-csv')?.addEventListener('click', () => {
      const rows = repState.usulan.rows.map((r, i) => [
        i + 1,
        r.name || '',
        r.unit || '',
        r.qty || '',
        r.price || '',
        rowSubtotal(r) || '',
        r.note || '',
      ]);
      F.exportCSV(
        `Format-Usulan-Kebutuhan-BOS-${state.school.fiscalYear}.csv`,
        ['No', 'Uraian Barang/Jasa & Spesifikasi', 'Satuan', 'Volume', 'Harga Satuan (Rp)', 'Jumlah Harga (Rp)', 'Keterangan'],
        rows
      );
      window.BOSModals.toast('Formulir Usulan Kebutuhan (.csv) berhasil diunduh.');
    });

    root.querySelector('#usl-add-row')?.addEventListener('click', () => {
      repState.usulan.rowCount += 1;
      ensureUsulanRows(repState.usulan.rowCount);
      renderUsulanStandalone(root);
    });
    root.querySelector('#usl-row-count')?.addEventListener('change', (e) => {
      repState.usulan.rowCount = Number(e.target.value) || 12;
      ensureUsulanRows(repState.usulan.rowCount);
      renderUsulanStandalone(root);
    });
    root.querySelector('#usl-include-kop')?.addEventListener('change', (e) => {
      repState.usulan.includeKop = e.target.checked;
      renderUsulanStandalone(root);
    });
    root.querySelector('#usl-clear-btn')?.addEventListener('click', () => {
      if (confirm('Kosongkan seluruh isian formulir usulan kebutuhan?')) {
        repState.usulan.meta = {
          nomor: '', nama: '', jabatan: '', penerimaNama: '', penerimaJabatan: '', tanggal: '', dibutuhkan: '',
          komponen: '', kegiatan: '', sumber: 'BOS Reguler', prioritas: 'Rutin', urgensi: '',
        };
        repState.usulan.rows = makeEmptyRows(repState.usulan.rowCount);
        renderUsulanStandalone(root);
      }
    });
    root.querySelectorAll('[data-usl-meta]').forEach((el) => {
      const evt = el.tagName === 'SELECT' ? 'change' : 'input';
      el.addEventListener(evt, () => {
        repState.usulan.meta[el.dataset.uslMeta] = el.value;
      });
    });
    root.querySelectorAll('[data-usl-check]').forEach((btn) => {
      btn.addEventListener('click', () => {
        repState.usulan.meta[btn.dataset.uslCheck] = btn.dataset.uslVal;
        renderUsulanStandalone(root);
      });
    });
    root.querySelectorAll('[data-usl-row]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const idx = Number(inp.dataset.uslRow);
        const field = inp.dataset.field;
        repState.usulan.rows[idx][field] = inp.value;
        const sub = rowSubtotal(repState.usulan.rows[idx]);
        const subCell = root.querySelector(`[data-usl-subtotal="${idx}"]`);
        if (subCell) subCell.textContent = sub > 0 ? F.rp(sub) : '—';
        const total = repState.usulan.rows.reduce((s, r) => s + rowSubtotal(r), 0);
        const totalCell = root.querySelector('#usl-grand-total');
        if (totalCell) totalCell.textContent = total > 0 ? F.rp(total) : 'Rp0';
      });
    });
  }

  function openBeritaAcaraTab(baId) {
    const state = window.BOSStore.getState();
    const item = (state.beritaAcara || []).find((x) => x.id === baId);
    repState.kind = 'ba';
    if (item) {
      repState.ba.activeId = item.id;
      repState.ba.mode = 'digital';
      repState.ba.rowCount = Math.max(8, (item.items || []).length);
      repState.ba.draft = {
        number: item.number || '',
        date: item.date || '',
        location: item.location || '',
        kegiatan: item.kegiatan || '',
        komponen: item.komponen || '',
        pemintaNama: item.pemintaNama || '',
        pemintaJabatan: item.pemintaJabatan || '',
        pemintaNip: item.pemintaNip || '',
        penerimaNama: item.penerimaNama || '',
        penerimaJabatan: item.penerimaJabatan || '',
        penerimaNip: item.penerimaNip || '',
        penyerahNama: item.penyerahNama || '',
        notes: item.notes || '',
        items: (item.items || []).map((r) => ({ ...r })),
      };
      ensureBaRows(repState.ba.rowCount);
    }
    const root = document.getElementById('view-root');
    if (root) render(root);
  }

  return { render, renderUsulanStandalone, openBeritaAcaraTab };
})();
