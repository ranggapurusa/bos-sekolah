// JAGABOS — Reference Data & Clean Empty Default State (SMPN 3 Pasrepan Satu Atap)
window.BOSData = (() => {
  const REFERENCE_TODAY = new Date().toISOString().slice(0, 10);

  const ACCOUNTS = [
    { id: 'bank', name: 'Bank Giro BOS', short: 'Bank', number: '-' },
    { id: 'tunai', name: 'Kas Tunai Bendahara', short: 'Kas Tunai', number: 'BRANKAS-01' },
  ];

  // 8 Komponen Utama BOSP Reguler (Permendikbudristek)
  const COMPONENTS = [
    { id: '07.12', code: '07.12', name: 'Pembayaran Honor Non-ASN', short: 'Honor Non-ASN', maxShare: 0.20, ruleNote: 'Maks. 20% dari pagu BOSP sekolah negeri' },
    { id: '05.08', code: '05.08', name: 'Pemeliharaan Sarana & Prasarana', short: 'Sarpras', maxShare: null, ruleNote: 'Perawatan ruang kelas, lab, sanitasi' },
    { id: '02.02', code: '02.02', name: 'Pengembangan Perpustakaan', short: 'Perpustakaan', maxShare: null, ruleNote: 'Buku teks utama, pengayaan & digital' },
    { id: '03.03', code: '03.03', name: 'Pembelajaran & Ekstrakurikuler', short: 'Pembelajaran', maxShare: null, ruleNote: 'Praktikum, OSN, pramuka & ekskul' },
    { id: '06.07', code: '06.07', name: 'Langganan Daya & Jasa', short: 'Daya & Jasa', maxShare: null, ruleNote: 'Listrik PLN, air PDAM, internet fiber' },
    { id: '05.09', code: '05.09', name: 'Penyediaan Alat Multimedia & TIK', short: 'Alat TIK', maxShare: null, ruleNote: 'Proyektor, perangkat lab, lisensi' },
    { id: '06.05', code: '06.05', name: 'Administrasi Kegiatan Sekolah', short: 'Administrasi', maxShare: null, ruleNote: 'ATK, penggandaan, pelaporan ARKAS' },
    { id: '04.06', code: '04.06', name: 'Asesmen & Evaluasi Pembelajaran', short: 'Asesmen', maxShare: null, ruleNote: 'ANBK, PTS, PAS, cetak rapor' },
    { id: '00.00', code: '00.00', name: 'Penerimaan Dana BOS / Non-Belanja', short: 'Penerimaan BOS', maxShare: null, isIncome: true, ruleNote: 'Transfer Kemenkeu, jasa giro, retur' },
  ];

  function createDefaultState() {
    return {
      version: 2,
      today: REFERENCE_TODAY,
      school: {
        name: 'SMPN 3 Pasrepan Satu Atap',
        shortName: 'SMPN 3 Pasrepan',
        npsn: '',
        address: '',
        fiscalYear: 2026,
        students: 0,
        unitCost: 0,
        bankName: '',
        bankAccount: '',
        principal: '',
        principalNip: '',
        treasurer: '',
        treasurerNip: '',
      },
      openingBalances: {
        bank: 0,
        tunai: 0,
      },
      budgets: {
        '07.12': 0,
        '05.08': 0,
        '02.02': 0,
        '03.03': 0,
        '06.07': 0,
        '05.09': 0,
        '06.05': 0,
        '04.06': 0,
      },
      transactions: [],
      debts: [],
      beritaAcara: [],
    };
  }

  return {
    REFERENCE_TODAY,
    ACCOUNTS,
    COMPONENTS,
    createDefaultState,
  };
})();
