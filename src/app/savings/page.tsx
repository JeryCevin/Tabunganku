'use client'

import { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import { supabase, MONTHS, SAVING_PERIOD_MONTHS, getCurrentPeriod, getYearForMonth, getPeriodLabel, type Member, type Saving } from '@/lib/supabase'

// Helper format mata uang (di luar komponen agar tidak di-recreate)
function formatRupiah(num: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(num)
}

// Definisikan tipe data hasil join Supabase
type SavingWithMember = Saving & {
  members: { name: string } | null
}

export default function SavingsPage() {
  const [members, setMembers] = useState<Member[]>([])
  const [savings, setSavings] = useState<SavingWithMember[]>([])
  const [loading, setLoading] = useState(true)
  const [filterMember, setFilterMember] = useState('')
  const [filterYear, setFilterYear] = useState('')

  useEffect(() => {
    fetchData()
  }, [])

  async function fetchData() {
    try {
      setLoading(true)
      // Ambil data anggota untuk dropdown filter & data setoran dengan join nama anggota
      const [{ data: mData }, { data: sData }] = await Promise.all([
        supabase.from('members').select('*').order('name'),
        supabase.from('savings')
          .select('*, members(name)')
          .order('created_at', { ascending: false }),
      ])

      setMembers(mData || [])
      setSavings((sData as SavingWithMember[]) || [])
    } catch (error) {
      console.error('Error:', error)
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Hapus catatan ini?')) return

    // Optimistic Update: Hapus di UI dulu agar terasa cepat
    const originalSavings = [...savings]
    setSavings(savings.filter(s => s.id !== id))

    const { error } = await supabase.from('savings').delete().eq('id', id)

    if (error) {
      alert('Gagal menghapus data')
      setSavings(originalSavings) // Kembalikan data jika gagal
    }
  }

  // --- LOGIKA FILTER & PERHITUNGAN (Memoized) ---
  const { filtered, years, totalFiltered } = useMemo(() => {
    // 1. Filter Data
    const f = savings.filter((s) => {
      const matchMember = filterMember ? s.member_id === filterMember : true
      const matchYear = filterYear ? s.year === Number(filterYear) : true
      return matchMember && matchYear
    })

    // 2. Ambil List Tahun yang Unik (Fix Error s.year)
    const y = Array.from(new Set(savings.map((s) => Number(s.year))))
      .filter((val) => !isNaN(val) && val !== 0)
      .sort((a, b) => b - a)

    // 3. Hitung Total
    const total = f.reduce((sum, s) => sum + Number(s.amount), 0)

    return { filtered: f, years: y, totalFiltered: total }
  }, [savings, filterMember, filterYear])

  if (loading) {
    return <div className="loading-spinner"><div className="spinner"></div></div>
  }

  return (
    <div className="animate-fadein">
      <div className="section-header">
        <div>
          <h1 className="page-title">Semua Setoran</h1>
          <p className="page-subtitle">
            {filtered.length} data · Periode <strong>{getPeriodLabel(getCurrentPeriod())}</strong>
          </p>
        </div>
        <Link href="/savings/new" className="btn btn-primary">
          ➕ Catat Setoran
        </Link>
      </div>

      {/* Filter Card */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="form-row">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Anggota</label>
            <select
              className="form-select"
              value={filterMember}
              onChange={(e) => setFilterMember(e.target.value)}
            >
              <option value="">Semua Anggota</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Tahun</label>
            <select
              className="form-select"
              value={filterYear}
              onChange={(e) => setFilterYear(e.target.value)}
            >
              <option value="">Semua Tahun</option>
              {years.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0, display: 'flex', alignItems: 'flex-end' }}>
            <button
              className="btn btn-secondary"
              onClick={() => { setFilterMember(''); setFilterYear('') }}
            >
              ✕ Reset
            </button>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">💵</div>
          <div className="empty-title">Tidak ada data</div>
          <p className="empty-desc">Belum ada setoran yang terekam.</p>
        </div>
      ) : (
        <div className="card">
          <div className="card-header">
            <span className="card-title">Riwayat Tabungan</span>
            <span style={{ color: 'var(--accent-green-light)', fontWeight: 800 }}>
              Total: {formatRupiah(totalFiltered)}
            </span>
          </div>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Nama Anggota</th>
                  <th>Tanggal</th>
                  <th>Periode</th>
                  <th>Jumlah</th>
                  <th>Metode</th>
                  <th style={{ width: 50 }}></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <Link href={`/members/${s.member_id}`} className="member-link">
                        {s.members?.name || '—'}
                      </Link>
                    </td>
                    <td style={{ fontSize: 13, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {new Date(s.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                    <td>
                      <span className="badge-month">{MONTHS[s.month - 1]}</span> {s.year}
                    </td>
                    <td style={{ color: 'var(--accent-green)', fontWeight: 700 }}>
                      {formatRupiah(Number(s.amount))}
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>{s.note || '-'}</td>
                    <td>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(s.id)}
                      >
                        🗑️
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}