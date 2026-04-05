'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { supabase, MONTHS, type Member, type Saving } from '@/lib/supabase'

function formatRupiah(num: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(num)
}

export default function MemberDetailPage() {
  const params = useParams()
  const memberId = params.id as string

  const [member, setMember] = useState<Member | null>(null)
  const [savings, setSavings] = useState<Saving[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const now = new Date()
  const currentYear = now.getFullYear()

  const [form, setForm] = useState({
    amount: '',
    month: String(now.getMonth() + 1),
    year: String(currentYear),
    note: '',
  })

  useEffect(() => {
    fetchData()
  }, [memberId])

  async function fetchData() {
    const [{ data: m }, { data: s }] = await Promise.all([
      supabase.from('members').select('*').eq('id', memberId).single(),
      supabase.from('savings').select('*').eq('member_id', memberId).order('year', { ascending: false }).order('month', { ascending: false }),
    ])
    setMember(m)
    setSavings(s || [])
    setLoading(false)
  }

  async function handleAddSaving(e: React.FormEvent) {
    e.preventDefault()
    if (!form.amount || Number(form.amount) <= 0) {
      setError('Jumlah tabungan harus lebih dari 0')
      return
    }

    // Check duplicate month/year
    const duplicate = savings.find(
      (s) => s.month === Number(form.month) && s.year === Number(form.year)
    )
    if (duplicate) {
      setError(`Sudah ada setoran untuk ${MONTHS[Number(form.month) - 1]} ${form.year}`)
      return
    }

    setSaving(true)
    setError('')

    const { error: err } = await supabase.from('savings').insert([{
      member_id: memberId,
      amount: Number(form.amount),
      month: Number(form.month),
      year: Number(form.year),
      note: form.note || null,
    }])

    if (err) {
      setError(err.message)
    } else {
      setShowModal(false)
      setForm({ amount: '', month: String(now.getMonth() + 1), year: String(currentYear), note: '' })
      fetchData()
    }
    setSaving(false)
  }

  async function handleDeleteSaving(id: string) {
    await supabase.from('savings').delete().eq('id', id)
    fetchData()
  }

  const totalAmount = savings.reduce((sum, s) => sum + Number(s.amount), 0)

  // Build month status for current year
  const currentYearSavings = savings.filter((s) => s.year === currentYear)
  const paidMonths = new Set(currentYearSavings.map((s) => s.month))

  if (loading) {
    return <div className="loading-spinner"><div className="spinner"></div></div>
  }

  if (!member) {
    return (
      <div className="empty-state">
        <div className="empty-icon">❓</div>
        <div className="empty-title">Anggota tidak ditemukan</div>
        <Link href="/members" className="btn btn-secondary" style={{ marginTop: 20, display: 'inline-flex' }}>
          ← Kembali
        </Link>
      </div>
    )
  }

  return (
    <div className="animate-fadein">
      <Link href="/members" className="back-link">← Kembali ke Anggota</Link>

      {/* Member Hero */}
      <div className="hero-gradient" style={{ display: 'flex', alignItems: 'center', gap: 24, marginBottom: 28 }}>
        <div style={{
          width: 72, height: 72, borderRadius: '50%',
          background: 'var(--gradient-brand)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 32, fontWeight: 700, color: 'white', flexShrink: 0
        }}>
          {member.name.charAt(0).toUpperCase()}
        </div>
        <div style={{ flex: 1 }}>
          <h1 className="page-title" style={{ marginBottom: 4 }}>{member.name}</h1>
          <p className="page-subtitle">
            Bergabung sejak {new Date(member.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div className="total-amount">{formatRupiah(totalAmount)}</div>
          <div className="stat-label" style={{ marginTop: 4 }}>Total Tabungan</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: 24, alignItems: 'start' }}>
        {/* Month Grid */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Status {currentYear}</span>
            <span className="badge badge-blue">{paidMonths.size}/12</span>
          </div>
          <div className="month-grid">
            {MONTHS.map((m, i) => {
              const monthNum = i + 1
              const paid = paidMonths.has(monthNum)
              const isCurrentMonth = monthNum === now.getMonth() + 1
              return (
                <div
                  key={m}
                  className={`month-pill ${paid ? 'paid' : isCurrentMonth ? 'unpaid' : ''}`}
                  title={paid ? `${m}: Sudah setor` : `${m}: Belum setor`}
                >
                  <div style={{ fontWeight: 600, fontSize: 12 }}>{m.slice(0, 3)}</div>
                  <div style={{ fontSize: 11 }}>{paid ? '✓' : isCurrentMonth ? '!' : '-'}</div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Savings Table */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Riwayat Setoran</span>
            <button id="btn-add-saving" className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>
              ➕ Tambah Setoran
            </button>
          </div>

          {savings.length === 0 ? (
            <div className="empty-state" style={{ padding: '32px 16px' }}>
              <div className="empty-icon" style={{ fontSize: 36 }}>💵</div>
              <div className="empty-title">Belum ada setoran</div>
              <button className="btn btn-primary btn-sm" style={{ marginTop: 16 }} onClick={() => setShowModal(true)}>
                Catat Setoran Pertama
              </button>
            </div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Bulan</th>
                    <th>Tahun</th>
                    <th>Jumlah</th>
                    <th>Catatan</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {savings.map((s) => (
                    <tr key={s.id}>
                      <td><strong>{MONTHS[s.month - 1]}</strong></td>
                      <td>{s.year}</td>
                      <td style={{ color: 'var(--accent-green-light)', fontWeight: 600 }}>
                        {formatRupiah(s.amount)}
                      </td>
                      <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>{s.note || '—'}</td>
                      <td>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDeleteSaving(s.id)}
                          title="Hapus setoran"
                        >
                          🗑️
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Add Saving Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal animate-slideup" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Tambah Setoran</div>
              <div className="modal-subtitle">Catat tabungan untuk {member.name}</div>
            </div>
            <form onSubmit={handleAddSaving}>
              {error && <div className="alert alert-error">⚠️ {error}</div>}

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Bulan</label>
                  <select
                    className="form-select"
                    value={form.month}
                    onChange={(e) => setForm({ ...form, month: e.target.value })}
                  >
                    {MONTHS.map((m, i) => (
                      <option key={m} value={i + 1}>{m}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Tahun</label>
                  <input
                    className="form-input"
                    type="number"
                    value={form.year}
                    onChange={(e) => setForm({ ...form, year: e.target.value })}
                    min="2020"
                    max="2030"
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Jumlah (Rp)</label>
                <div className="currency-input-wrapper">
                  <span className="currency-prefix">Rp</span>
                  <input
                    id="input-saving-amount"
                    className="form-input"
                    type="number"
                    placeholder="50000"
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    min="1"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Catatan (opsional)</label>
                <input
                  className="form-input"
                  type="text"
                  placeholder="Contoh: Via transfer BCA"
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                />
              </div>

              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => { setShowModal(false); setError('') }}>
                  Batal
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? '⏳ Menyimpan...' : '✅ Simpan Setoran'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
