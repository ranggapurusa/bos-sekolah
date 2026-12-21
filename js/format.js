// KasBOS — Indonesian Rupiah, Date, Escape, and CSV Formatting Utilities
window.BOSFormat = (() => {
  const MINUS = '\u2212';
  const nfInt = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
  const nfDec1 = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const MONTHS_LONG = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  function rp(value) {
    const n = Math.round(Number(value) || 0);
    if (n < 0) return `${MINUS}Rp${nfInt.format(Math.abs(n))}`;
    return `Rp${nfInt.format(n)}`;
  }

  function rpSigned(value, forcePlus = false) {
    const n = Math.round(Number(value) || 0);
    if (n > 0) return `${forcePlus ? '+' : ''}Rp${nfInt.format(n)}`;
    if (n < 0) return `${MINUS}Rp${nfInt.format(Math.abs(n))}`;
    return 'Rp0';
  }

  function rpCompact(value) {
    const n = Number(value) || 0;
    const abs = Math.abs(n);
    const sign = n < 0 ? MINUS : '';
    if (abs >= 1_000_000_000) return `${sign}Rp${nfDec1.format(abs / 1_000_000_000)} M`;
    if (abs >= 1_000_000) {
      const jt = abs / 1_000_000;
      const formatted = jt >= 100 || Number.isInteger(jt) ? nfInt.format(Math.round(jt)) : nfDec1.format(jt);
      return `${sign}Rp${formatted} jt`;
    }
    if (abs >= 1_000) return `${sign}Rp${nfInt.format(Math.round(abs / 1_000))} rb`;
    return `${sign}Rp${nfInt.format(Math.round(abs))}`;
  }

  function pct(ratio, decimals = 1) {
    const val = (Number(ratio) || 0) * 100;
    return `${new Intl.NumberFormat('id-ID', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(val)}%`;
  }

  function int(value) {
    return nfInt.format(Math.round(Number(value) || 0));
  }

  function dateShort(iso) {
    if (!iso) return '—';
    const [y, m, d] = String(iso).split('-').map(Number);
    if (!y || !m || !d) return iso;
    return `${String(d).padStart(2, '0')} ${MONTHS_SHORT[m - 1]} ${y}`;
  }

  function dateLong(iso) {
    if (!iso) return '—';
    const [y, m, d] = String(iso).split('-').map(Number);
    if (!y || !m || !d) return iso;
    return `${d} ${MONTHS_LONG[m - 1]} ${y}`;
  }

  function daysBetween(fromIso, toIso) {
    const a = new Date(fromIso + 'T00:00:00');
    const b = new Date(toIso + 'T00:00:00');
    return Math.round((b - a) / 86400000);
  }

  function dueLabel(dueDate, refDate) {
    const diff = daysBetween(refDate, dueDate);
    if (diff < 0) return { text: `Lewat ${Math.abs(diff)} hari`, state: 'overdue', diff };
    if (diff === 0) return { text: 'Jatuh tempo hari ini', state: 'soon', diff };
    if (diff <= 7) return { text: `${diff} hari lagi`, state: 'soon', diff };
    return { text: dateShort(dueDate), state: 'active', diff };
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportCSV(filename, headers, rows) {
    const clean = (v) => {
      const s = String(v ?? '');
      return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [headers.map(clean).join(','), ...rows.map((r) => r.map(clean).join(','))];
    downloadFile(filename, '\uFEFF' + lines.join('\n'), 'text/csv;charset=utf-8');
  }

  return {
    MINUS,
    MONTHS_SHORT,
    MONTHS_LONG,
    rp,
    rpSigned,
    rpCompact,
    pct,
    int,
    dateShort,
    dateLong,
    daysBetween,
    dueLabel,
    esc,
    downloadFile,
    exportCSV,
  };
})();
