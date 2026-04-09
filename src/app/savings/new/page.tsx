'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  supabase,
  MONTHS,
  SAVING_PERIOD_MONTHS,
  getCurrentPeriod,
  getYearForMonth,
  getPeriodLabel,
  type Member,
} from '@/lib/supabase'

function formatRupiah(num: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(num)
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

function getDefaultMonth() {
  const m = new Date().getMonth() + 1
  return SAVING_PERIOD_MONTHS.includes(m) ? m : 5
}

export default function NewSavingPage() {
  const router = useRouter()
  const [members, setMembers] = useState<Member[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const defaultMonth = getDefaultMonth()

  const [form, setForm] = useState({
    member_id: '',
    amount: '',
    amountCustom: '',
    month: String(defaultMonth),
    note: '',
    date: todayDate(),
  })

  // Tahun otomatis berdasarkan bulan
  const formYear = getYearForMonth(Number(form.month), period)

  useEffect(() => {
    supabase.from('members').select('*').order('created_at').then(({ data }) => {
      setMembers(data || [])
      if (data && data.length > 0) {
        setForm((f) => ({ ...f, member_id: data[0].id }))
      }
      setLoading(false)
    })
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (!form.member_id) {
      setError('Pilih anggota terlebih dahulu')
      return
    }

    const finalAmount = form.amount === 'custom' ? form.amountCustom : form.amount
    if (!finalAmount || Number(finalAmount) <= 0) {
      setError('Jumlah tabungan harus lebih dari 0')
      return
    }

    const monthNum = Number(form.month)
    const yearNum = formYear

    // Cek duplikasi
    const { data: existing } = await supabase
      .from('savings')
      .select('id')
      .eq('member_id', form.member_id)
      .eq('month', monthNum)
      .eq('year', yearNum)
      .single()

    if (existing) {
      const member = members.find((m) => m.id === form.member_id)
      setError(`${member?.name} sudah setor untuk ${MONTHS[monthNum - 1]} ${yearNum}`)
      return
    }

    setSaving(true)
    const { error: err } = await supabase.from('savings').insert([{
      member_id: form.member_id,
      amount: Number(finalAmount),
      month: monthNum,
      year: yearNum,
      note: form.note || null,
    }])

    if (err) {
      setError(err.message)
      setSaving(false)
    } else {
      setSuccess(true)
      setTimeout(() => router.push('/'), 1500)
    }
  }

  if (loading) {
    return <div className="loading-spinner"><div className="spinner"></div></div>
  }

  return (
    <div className="animate-fadein" style={{ maxWidth: 600, margin: '0 auto' }}>
      <Link href="/" className="back-link">← Kembali ke Dashboard</Link>

      <div className="card">
        <div className="modal-header" style={{ marginBottom: 24 }}>
          <div className="modal-title" style={{ fontSize: 22 }}>🌸 Catat Setoran Baru</div>
          <div className="modal-subtitle">
            Periode aktif: <strong>{getPeriodLabel(period)}</strong>
          </div>
        </div>

        {success ? (
          <div className="alert alert-success" style={{ fontSize: 16, justifyContent: 'center', padding: '20px' }}>
            ✅ Setoran berhasil disimpan! Mengalihkan...
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            {error && <div className="alert alert-error">⚠️ {error}</div>}

            {members.length === 0 ? (
              <div className="alert alert-error">
                ⚠️ Belum ada anggota. <Link href="/members" style={{ color: 'inherit', textDecoration: 'underline' }}>Tambah anggota dulu</Link>
              </div>
            ) : (
              <>
                {/* Anggota */}
                <div className="form-group">
                  <label className="form-label">Anggota</label>
                  <select
                    id="select-member"
                    className="form-select"
                    value={form.member_id}
                    onChange={(e) => setForm({ ...form, member_id: e.target.value })}
                    required
                  >
                    <option value="">Pilih Anggota</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>

                {/* Tanggal Setor */}
                <div className="form-group">
                  <label className="form-label">Tanggal Setor</label>
                  <input
                    id="input-date"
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
                    id="select-month"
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
                    🗓️ Tahun otomatis: <strong>{formYear}</strong>
                  </p>
                </div>

                {/* Jumlah — combobox + manual */}
                <div className="form-group">
                  <label className="form-label">Jumlah Tabungan</label>
                  <select
                    id="select-amount"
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
                        id="input-amount"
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
                    id="select-note"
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
                  <Link href="/" className="btn btn-secondary">Batal</Link>
                  <button
                    type="submit"
                    id="btn-submit-saving"
                    className="btn btn-primary"
                    disabled={saving || members.length === 0}
                  >
                    {saving ? '⏳ Menyimpan...' : '✅ Simpan Setoran'}
                  </button>
                </div>
              </>
            )}
          </form>
        )}
      </div>
    </div>
  )
}
