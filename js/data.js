// JAGABOS — Reference Data & Juknis Permendikdasmen No. 8 Tahun 2026 (SMPN 3 Pasrepan Satu Atap)
window.BOSData = (() => {
  const REFERENCE_TODAY = new Date().toISOString().slice(0, 10);

  const ACCOUNTS = [
    { id: 'bank', name: 'Bank Giro BOS', short: 'Bank', number: '-' },
    { id: 'tunai', name: 'Kas Tunai Bendahara', short: 'Kas Tunai', number: 'BRANKAS-01' },
  ];

  // Referensi Resmi Permendikdasmen Nomor 8 Tahun 2026 (diundangkan 6 Februari 2026)
  const JUKNIS_2026 = {
    regulation: 'Permendikdasmen No. 8 Tahun 2026',
    enacted: '6 Februari 2026 (BNRI 2026 No. 89)',
    unitCostRegulation: 'Kepmendikdasmen No. 1/P/2026 (Pasal 25 & 72 Permendikdasmen 8/2026)',
    principles: ['Fleksibel', 'Efektif', 'Efisien', 'Akuntabel', 'Transparan'],
    unitCostPresets: [
      // Kab. Pasuruan — Satuan Biaya Majemuk TA 2026 (Kepmendikdasmen No. 1/P/2026)
      { id: 'smp_pasuruan', group: 'Kabupaten Pasuruan (Majemuk TA 2026)', level: 'SMP', label: 'SMP — Kab. Pasuruan (Rp 1.130.000)', amount: 1130000 },
      { id: 'sd_pasuruan', group: 'Kabupaten Pasuruan (Majemuk TA 2026)', level: 'SD', label: 'SD — Kab. Pasuruan (Rp 920.000)', amount: 920000 },
      { id: 'sma_pasuruan', group: 'Kabupaten Pasuruan (Majemuk TA 2026)', level: 'SMA', label: 'SMA — Kab. Pasuruan (Rp 1.540.000)', amount: 1540000 },
      { id: 'smk_pasuruan', group: 'Kabupaten Pasuruan (Majemuk TA 2026)', level: 'SMK', label: 'SMK — Kab. Pasuruan (Rp 1.640.000)', amount: 1640000 },
      { id: 'slb_pasuruan', group: 'Kabupaten Pasuruan (Majemuk TA 2026)', level: 'SLB', label: 'SLB — Kab. Pasuruan (Rp 3.590.000)', amount: 3590000 },
      // Batas Dasar Nasional BOS Reguler
      { id: 'sd_nasional', group: 'Satuan Biaya Dasar Nasional', level: 'SD', label: 'SD — Dasar Nasional (Rp 900.000)', amount: 900000 },
      { id: 'smp_nasional', group: 'Satuan Biaya Dasar Nasional', level: 'SMP', label: 'SMP — Dasar Nasional (Rp 1.100.000)', amount: 1100000 },
      { id: 'sma_nasional', group: 'Satuan Biaya Dasar Nasional', level: 'SMA', label: 'SMA — Dasar Nasional (Rp 1.500.000)', amount: 1500000 },
      { id: 'smk_nasional', group: 'Satuan Biaya Dasar Nasional', level: 'SMK', label: 'SMK — Dasar Nasional (Rp 1.600.000)', amount: 1600000 },
      { id: 'slb_nasional', group: 'Satuan Biaya Dasar Nasional', level: 'SLB', label: 'SLB — Dasar Nasional (Rp 3.500.000)', amount: 3500000 },
    ],
    limits: {
      perpusMinShare: 0.10,       // Pasal 42(2): wajib paling sedikit 10% BOS Reguler untuk penyediaan buku
      sarprasMaxShare: 0.20,      // Pasal 42(3): paling banyak 20% BOS Reguler (rusak ringan nonstruktural)
      honorMaxNegeri: 0.20,       // Pasal 42(4)a: paling banyak 20% untuk Satuan Pendidikan negeri
      honorMaxSwasta: 0.40,       // Pasal 42(4)b: paling banyak 40% untuk Satuan Pendidikan masyarakat/swasta
      tahap1MinRealisasi: 0.50,   // Pasal 58(2): syarat salur Tahap II minimal realisasi 50% Tahap I
      minStudentsSpecial: 60,     // Pasal 26(1): SLB, Sekolah Terintegrasi (Satu Atap), Daerah Khusus < 60 dihitung 60 murid
    },
    deadlines: [
      { label: 'Laporan Realisasi Tahap I', due: 'Paling lambat 31 Juli', note: 'Syarat salur Tahap II: realisasi min. 50% Tahap I (Pasal 56 & 58). Telat: -2% (Agu), -3% (Sep), -4% (1–25 Okt), lewat 25 Okt tidak salur Tahap II.' },
      { label: 'Laporan Realisasi Keseluruhan (1 TA)', due: 'Paling lambat 31 Januari TA berikutnya', note: 'Meliputi realisasi 1 TA, laporan sisa dana, & penyelesaian PBJ (Pasal 56–57). Telat: -2% (Feb), -3% (Mar), -4% (1 Apr–25 Jun), lewat 25 Jun tidak salur.' },
      { label: 'Pemutakhiran Data Dapodik', due: 'Paling lambat 31 Agustus TA sebelumnya', note: 'Dasar penetapan penerima & jumlah Murid ber-NISN (Pasal 9 & 25).' },
    ],
    honorRequirements: {
      guru: 'Non-ASN, tercatat di Aplikasi Dapodik, memiliki NUPTK, dan belum mendapatkan Tunjangan Profesi Guru (Pasal 43 ayat 2).',
      tendik: 'Non-ASN dan ditugaskan oleh Kepala Sekolah dibuktikan dengan surat penugasan atau SK (Pasal 43 ayat 3).',
    },
    prohibitions: [
      'Transfer Dana BOSP ke rekening pribadi atau lainnya untuk kepentingan selain penggunaan dana (Pasal 66 ayat 1 huruf a).',
      'Membungakan Dana BOSP untuk kepentingan pribadi (huruf b).',
      'Meminjamkan Dana BOSP kepada pihak lain (huruf c).',
      'Membeli perangkat lunak pelaporan keuangan Dana BOSP atau sejenisnya (huruf d).',
      'Menyewa aplikasi pendataan atau aplikasi daring penerimaan Murid baru (huruf e).',
      'Membiayai kegiatan yang tidak menjadi prioritas Satuan Pendidikan (huruf f).',
      'Membiayai kegiatan dengan mekanisme iuran (huruf g).',
      'Membiayai kebutuhan pribadi pendidik, tenaga kependidikan, dan/atau Murid (huruf h).',
      'Memelihara prasarana dengan kategori kerusakan sedang dan berat (huruf i).',
      'Membangun gedung atau ruangan baru (huruf j).',
      'Membeli instrumen investasi (huruf k).',
      'Membiayai pelatihan/sosialisasi/pendampingan program BOSP yang diselenggarakan pihak selain Dinas/Kementerian (huruf l).',
      'Membiayai kegiatan yang telah dibiayai secara penuh oleh sumber lain yang sah (huruf m).',
      'Menggunakan Dana BOSP untuk kepentingan pribadi atau kelompok tertentu (huruf n).',
      'Menjadi distributor atau pengecer bahan pembelajaran, buku, APE, dan/atau peralatan lainnya kepada sekolah/Murid (huruf o).',
    ],
  };

  // 10 Komponen Resmi Penggunaan Dana BOS Reguler untuk SD/SMP/SMA (Permendikdasmen No. 8 Tahun 2026 Pasal 42 ayat 1 huruf a–i & l)
  const COMPONENTS = [
    {
      id: '01.01', code: '01.01', letter: 'a',
      name: 'Penerimaan Murid Baru', short: 'Penerimaan Murid',
      ruleNote: 'Pasal 42(1)a · Formulir, publikasi, MPLS, pendataan ulang, identifikasi MBK (dilarang sewa aplikasi PPDB daring)',
    },
    {
      id: '02.02', code: '02.02', letter: 'b',
      name: 'Pengembangan Perpustakaan', short: 'Perpustakaan',
      minShare: 0.10,
      ruleNote: 'Pasal 42(2) · WAJIB min. 10% alokasi BOS Reguler untuk buku (buku.kemendikdasmen.go.id)',
    },
    {
      id: '03.03', code: '03.03', letter: 'c',
      name: 'Kegiatan Pembelajaran & Ekstrakurikuler', short: 'Pembelajaran & Ekskul',
      ruleNote: 'Pasal 42(1)c · Alat pendidikan, koding & AI, LMS, remedial, pramuka, lomba dalam negeri, penguatan karakter',
    },
    {
      id: '04.06', code: '04.06', letter: 'd',
      name: 'Asesmen & Evaluasi Pembelajaran', short: 'Asesmen & Evaluasi',
      ruleNote: 'Pasal 42(1)d · Ulangan harian/PTS/PAS, perangkat asesmen, tes kemampuan akademik Murid, refleksi',
    },
    {
      id: '06.05', code: '06.05', letter: 'e',
      name: 'Administrasi Kegiatan Sekolah', short: 'Administrasi Sekolah',
      ruleNote: 'Pasal 42(1)e · Operasional rutin PTM/PJJ, ATK, kebersihan, perencanaan/evaluasi, cetak & fotokopi ijazah',
    },
    {
      id: '04.07', code: '04.07', letter: 'f',
      name: 'Pengembangan Profesi Guru & Tendik', short: 'Profesi GTK',
      ruleNote: 'Pasal 42(1)f · Pelatihan pembelajaran mendalam, koding & AI, digitalisasi, komunitas belajar/MGMP',
    },
    {
      id: '06.07', code: '06.07', letter: 'g',
      name: 'Langganan Daya & Jasa', short: 'Daya & Jasa',
      ruleNote: 'Pasal 42(1)g · Listrik, air, telepon, internet, pulsa/paket data PJJ, genset/panel surya',
    },
    {
      id: '05.08', code: '05.08', letter: 'h',
      name: 'Pemeliharaan Sarana & Prasarana Sekolah', short: 'Sarpras',
      maxShare: 0.20,
      ruleNote: 'Pasal 42(3) · MAKS. 20% alokasi BOS Reguler · hanya rusak ringan nonstruktural, dilarang bangun ruang baru',
    },
    {
      id: '05.09', code: '05.09', letter: 'i',
      name: 'Penyediaan Alat Multimedia Pembelajaran', short: 'Alat Multimedia',
      ruleNote: 'Pasal 42(1)i · PC/all-in-one, printer/scanner, laptop, LCD proyektor, perangkat praktik 3D',
    },
    {
      id: '07.12', code: '07.12', letter: 'l',
      name: 'Pembayaran Honor', short: 'Pembayaran Honor',
      isHonor: true,
      maxShareNegeri: 0.20,
      maxShareSwasta: 0.40,
      ruleNote: 'Pasal 42(4) & 43 · MAKS. 20% (Negeri) / 40% (Swasta) · Non-ASN Dapodik, NUPTK & non-TPG (guru), SK KS (tendik)',
    },
    {
      id: '00.00', code: '00.00', letter: '-',
      name: 'Penerimaan Dana BOS / Non-Belanja', short: 'Penerimaan BOS',
      isIncome: true,
      ruleNote: 'Pasal 8(2) · Pencairan BOS Reguler, BOS Kinerja, BOS Afirmasi, jasa giro, pengembalian panjar/retur',
    },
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
        status: 'negeri', // 'negeri' (maks honor 20%) | 'swasta' (maks honor 40%)
        isSpecial60: true, // Pasal 26(1): Sekolah Terintegrasi (Satu Atap) / SLB / Daerah Khusus (<60 dihitung 60 murid)
        fiscalYear: 2026,
        students: 0,
        unitCostPreset: 'smp_pasuruan', // Kepmendikdasmen No. 1/P/2026 (SMP Kab. Pasuruan)
        unitCost: 1130000,
        bankName: '',
        bankAccount: '',
        bankAccountName: '', // Pasal 33(1): harus sesuai Dapodik & diawali NPSN
        principal: '',
        principalNip: '',
        treasurer: '',
        treasurerNip: '',
        timBos: {
          guru: '',
          komite: '',
          waliMurid: '',
        },
      },
      openingBalances: {
        bank: 0,
        tunai: 0,
      },
      budgets: {
        '01.01': 0,
        '02.02': 0,
        '03.03': 0,
        '04.06': 0,
        '06.05': 0,
        '04.07': 0,
        '06.07': 0,
        '05.08': 0,
        '05.09': 0,
        '07.12': 0,
      },
      transactions: [],
      debts: [],
      beritaAcara: [],
      usulanList: [],
    };
  }

  return {
    REFERENCE_TODAY,
    ACCOUNTS,
    JUKNIS_2026,
    COMPONENTS,
    createDefaultState,
  };
})();
