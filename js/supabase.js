// JAGABOS — Lightweight Supabase Data API Client (Publishable Key Only — Safe for Browser)
window.BOSSupabase = (() => {
  const SUPABASE_URL = 'https://uypqxsbiptgcdcrfodbi.supabase.co';
  const PUBLISHABLE_KEY = 'sb_publishable_pDUKO-sY_zHloGCAEgsAVA_FwtplJsI';
  const TABLE = 'usulan_kebutuhan';

  const baseHeaders = () => ({
    apikey: PUBLISHABLE_KEY,
    'Content-Type': 'application/json',
  });

  function toRow(u) {
    return {
      id: u.id,
      nomor: u.nomor,
      status: u.status || 'menunggu',
      nama: u.nama || '',
      jabatan: u.jabatan || '',
      penerima_nama: u.penerimaNama || '',
      penerima_jabatan: u.penerimaJabatan || '',
      tanggal: u.tanggal || '',
      dibutuhkan: u.dibutuhkan || '',
      kegiatan: u.kegiatan || '',
      komponen: u.komponen || '',
      sumber: u.sumber || 'BOSP Reguler',
      prioritas: u.prioritas || 'Rutin',
      urgensi: u.urgensi || '',
      items: Array.isArray(u.items) ? u.items : [],
      total_amount: Math.round(Number(u.totalAmount) || 0),
      created_at: u.createdAt || new Date().toISOString(),
    };
  }

  function fromRow(r) {
    return {
      id: r.id,
      nomor: r.nomor,
      status: r.status || 'menunggu',
      nama: r.nama || '',
      jabatan: r.jabatan || '',
      penerimaNama: r.penerima_nama || '',
      penerimaJabatan: r.penerima_jabatan || '',
      tanggal: r.tanggal || '',
      dibutuhkan: r.dibutuhkan || '',
      kegiatan: r.kegiatan || '',
      komponen: r.komponen || '',
      sumber: r.sumber || 'BOSP Reguler',
      prioritas: r.prioritas || 'Rutin',
      urgensi: r.urgensi || '',
      items: Array.isArray(r.items) ? r.items : [],
      totalAmount: Number(r.total_amount) || 0,
      createdAt: r.created_at || new Date().toISOString(),
    };
  }

  async function listUsulan() {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/${TABLE}?select=*&order=created_at.desc`,
      { headers: baseHeaders() }
    );
    if (!res.ok) {
      throw new Error(`Supabase GET gagal (${res.status})`);
    }
    const rows = await res.json();
    return Array.isArray(rows) ? rows.map(fromRow) : [];
  }

  async function insertUsulan(record) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${TABLE}`, {
      method: 'POST',
      headers: { ...baseHeaders(), Prefer: 'return=representation' },
      body: JSON.stringify(toRow(record)),
    });
    if (!res.ok) {
      throw new Error(`Supabase POST gagal (${res.status})`);
    }
    const data = await res.json();
    return Array.isArray(data) && data[0] ? fromRow(data[0]) : record;
  }

  async function updateUsulanStatus(id, status) {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/${TABLE}?id=eq.${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        headers: { ...baseHeaders(), Prefer: 'return=minimal' },
        body: JSON.stringify({ status }),
      }
    );
    if (!res.ok) {
      throw new Error(`Supabase PATCH gagal (${res.status})`);
    }
  }

  async function deleteUsulan(id) {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/${TABLE}?id=eq.${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
        headers: { ...baseHeaders(), Prefer: 'return=minimal' },
      }
    );
    if (!res.ok) {
      throw new Error(`Supabase DELETE gagal (${res.status})`);
    }
  }

  return {
    SUPABASE_URL,
    listUsulan,
    insertUsulan,
    updateUsulanStatus,
    deleteUsulan,
  };
})();
