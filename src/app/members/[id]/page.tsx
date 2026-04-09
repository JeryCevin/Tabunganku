'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import {
  supabase,
  MONTHS,
  SAVING_PERIOD_MONTHS,
  getCurrentPeriod,
  getYearForMonth,
  getPeriodLabel,
  type Member,
  type Saving,
} from '@/lib/supabase'

function formatRupiah(num: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(num)
}

function formatTanggal(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function todayDate() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const AMOUNT_OPTIONS = [
  { label: 'Rp 25.000', value: '25000' },
  { label: 'Rp 50.000', value: '50000' },
  { label: 'Rp 100.000', value: '100000' },
  { label: 'Rp 150.000', value: '150000' },
  { label: 'Rp 200.000', value: '200000' },
  { label: 'Rp 250.000', value: '250000' },
  { label: 'Rp 300.000', value: '300000' },
  { label: 'Rp 500.000', value: '500000' },
  { label: 'Rp 750.000', value: '750000' },
  { label: 'Rp 1.000.000', value: '1000000' },
]

const NOTE_OPTIONS = ['Via Transfer BCA', 'Via Transfer DANA', 'Cash']

const period = getCurrentPeriod()

// Default form month: bulan ini jika dalam periode, else Mei
function getDefaultMonth() {
  const m = new Date().getMonth() + 1
  return SAVING_PERIOD_MONTHS.includes(m) ? m : 5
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

  const defaultMonth = getDefaultMonth()

  const [form, setForm] = useState({
    amount: '',
    amountCustom: '',
    month: String(defaultMonth),
    note: '',
    date: todayDate(),
  })

  // Tahun otomatis berdasarkan bulan yang dipilih
  const formYear = getYearForMonth(Number(form.month), period)

  useEffect(() => {
    fetchData()
  }, [memberId])

  async function fetchData() {
    const [{ data: m }, { data: s }] = await Promise.all([
      supabase.from('members').select('*').eq('id', memberId).single(),
      supabase.from('savings')
        .select('*')
        .eq('member_id', memberId)
        .order('year', { ascending: false })
        .order('month', { ascending: false }),
    ])
    setMember(m)
    setSavings(s || [])
    setLoading(false)
  }

  function resetForm() {
    const m = getDefaultMonth()
    setForm({ amount: '', amountCustom: '', month: String(m), note: '', date: todayDate() })
    setError('')
  }

  async function handleAddSaving(e: React.FormEvent) {
    e.preventDefault()

    const finalAmount = form.amount === 'custom' ? form.amountCustom : form.amount
    if (!finalAmount || Number(finalAmount) <= 0) {
      setError('Jumlah tabungan harus lebih dari 0')
      return
    }

    const monthNum = Number(form.month)
    const yearNum = formYear

    // Cek duplikasi
    const duplicate = savings.find(s => s.month === monthNum && s.year === yearNum)
    if (duplicate) {
      setError(`Sudah ada setoran untuk ${MONTHS[monthNum - 1]} ${yearNum}`)
      return
    }

    setSaving(true)
    setError('')

    const { error: err } = await supabase.from('savings').insert([{
      member_id: memberId,
      amount: Number(finalAmount),
      month: monthNum,
      year: yearNum,
      note: form.note || null,
    }])

    if (err) {
      setError(err.message)
    } else {
      setShowModal(false)
      resetForm()
      fetchData()
    }
    setSaving(false)
  }

  async function handleDeleteSaving(id: string) {
    await supabase.from('savings').delete().eq('id', id)
    fetchData()
  }

  const totalAmount = savings.reduce((sum, s) => sum + Number(s.amount), 0)

  // Hitung status setiap bulan periode
  const isPaidInPeriod = (month: number) => {
    const year = getYearForMonth(month, period)
    return savings.some(s => s.month === month && s.year === year)
  }

  const paidCount = SAVING_PERIOD_MONTHS.filter(m => isPaidInPeriod(m)).length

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
      <div className="hero-gradient" style={{ display: 'flex', alignItems: 'center', gap: 24, marginBottom: 28, flexWrap: 'wrap' }}>
        <div style={{
          width: 72, height: 72, borderRadius: '50%',
          background: 'var(--gradient-brand)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 32, fontWeight: 700, color: 'white', flexShrink: 0
        }}>
          {member.name.charAt(0).toUpperCase()}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1 className="page-title" style={{ marginBottom: 4 }}>{member.name}</h1>
          <p className="page-subtitle">
            Bergabung sejak {new Date(member.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
        <div>
          <div className="total-amount">{formatRupiah(totalAmount)}</div>
          <div className="stat-label" style={{ marginTop: 4 }}>Total Tabungan</div>
        </div>
      </div>

      <div className="dashboard-grid" style={{ alignItems: 'start' }}>
        {/* Month Grid — Siklus Mei–Februari */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Status Periode</span>
            <span className="badge badge-blue">{paidCount}/10</span>
          </div>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
            📅 {getPeriodLabel(period)}
          </p>
          <div className="month-grid">
            {SAVING_PERIOD_MONTHS.map((monthNum) => {
              const paid = isPaidInPeriod(monthNum)
              const yearLabel = getYearForMonth(monthNum, period)
              const now = new Date()
              const isCurrentMonth =
                monthNum === now.getMonth() + 1 &&
                yearLabel === (monthNum >= 5 ? period.startYear : period.endYear)
              return (
                <div
                  key={monthNum}
                  className={`month-pill ${paid ? 'paid' : isCurrentMonth ? 'unpaid' : ''}`}
                  title={`${MONTHS[monthNum - 1]} ${yearLabel}: ${paid ? 'Sudah setor' : 'Belum setor'}`}
                >
                  <div style={{ fontWeight: 600, fontSize: 12 }}>{MONTHS[monthNum - 1].slice(0, 3)}</div>
                  <div style={{ fontSize: 10, opacity: 0.7 }}>{yearLabel}</div>
                  <div style={{ fontSize: 11 }}>{paid ? '✓' : isCurrentMonth ? '!' : '-'}</div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Savings History Table */}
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
                    <th>Tanggal</th>
                    <th>Periode</th>
                    <th>Jumlah</th>
                    <th>Metode</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {savings.map((s) => (
                    <tr key={s.id}>
                      <td style={{ whiteSpace: 'nowrap', fontSize: 13, color: 'var(--text-muted)' }}>
                        {formatTanggal(s.created_at)}
                      </td>
                      <td>
                        <strong>{MONTHS[s.month - 1]}</strong>
                        <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 4 }}>{s.year}</span>
                      </td>
                      <td style={{ color: 'var(--accent-green)', fontWeight: 600 }}>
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
        <div className="modal-overlay" onClick={() => { setShowModal(false); resetForm() }}>
          <div className="modal animate-slideup" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Tambah Setoran</div>
              <div className="modal-subtitle">Catat tabungan untuk {member.name}</div>
            </div>
            <form onSubmit={handleAddSaving}>
              {error && <div className="alert alert-error">⚠️ {error}</div>}

              {/* Tanggal otomatis hari ini */}
              <div className="form-group">
                <label className="form-label">Tanggal Setor</label>
                <input
                  className="form-input"
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                />
                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                  📅 Otomatis hari ini – bisa diubah jika perlu
                </p>
              </div>

              {/* Bulan — hanya bulan dalam siklus */}
              <div className="form-group">
                <label className="form-label">Bulan Setoran</label>
                <select
                  className="form-select"
                  value={form.month}
                  onChange={(e) => setForm({ ...form, month: e.target.value })}
                >
                  {SAVING_PERIOD_MONTHS.map((m) => {
                    const y = getYearForMonth(m, period)
                    return (
                      <option key={m} value={m}>
                        {MONTHS[m - 1]} {y}
                      </option>
                    )
                  })}
                </select>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                  🗓️ Tahun otomatis: <strong>{formYear}</strong> · Periode {getPeriodLabel(period)}
                </p>
              </div>

              {/* Jumlah — combobox + manual */}
              <div className="form-group">
                <label className="form-label">Jumlah Tabungan</label>
                <select
                  className="form-select"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value, amountCustom: '' })}
                  style={{ marginBottom: 8 }}
                >
                  <option value="">— Pilih Jumlah —</option>
                  {AMOUNT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                  <option value="custom">✏️ Input manual...</option>
                </select>
                {form.amount === 'custom' && (
                  <div className="currency-input-wrapper">
                    <span className="currency-prefix">Rp</span>
                    <input
                      className="form-input"
                      type="number"
                      placeholder="Masukkan jumlah..."
                      value={form.amountCustom}
                      onChange={(e) => setForm({ ...form, amountCustom: e.target.value })}
                      min="1"
                      autoFocus
                    />
                  </div>
                )}
                {form.amount && form.amount !== 'custom' && (
                  <p style={{ fontSize: 13, color: 'var(--accent-green)', fontWeight: 600, marginTop: 4 }}>
                    💰 {formatRupiah(Number(form.amount))}
                  </p>
                )}
              </div>

              {/* Metode Pembayaran */}
              <div className="form-group">
                <label className="form-label">Metode Pembayaran</label>
                <select
                  className="form-select"
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                >
                  <option value="">— Pilih Metode —</option>
                  {NOTE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => { setShowModal(false); resetForm() }}>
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
