'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase, MONTHS, type Member } from '@/lib/supabase'

export default function NewSavingPage() {
  const router = useRouter()
  const [members, setMembers] = useState<Member[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const now = new Date()

  const [form, setForm] = useState({
    member_id: '',
    amount: '',
    month: String(now.getMonth() + 1),
    year: String(now.getFullYear()),
    note: '',
  })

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
    if (!form.amount || Number(form.amount) <= 0) {
      setError('Jumlah tabungan harus lebih dari 0')
      return
    }

    // Check duplicate
    const { data: existing } = await supabase
      .from('savings')
      .select('id')
      .eq('member_id', form.member_id)
      .eq('month', Number(form.month))
      .eq('year', Number(form.year))
      .single()

    if (existing) {
      const member = members.find((m) => m.id === form.member_id)
      setError(`${member?.name} sudah setor untuk ${MONTHS[Number(form.month) - 1]} ${form.year}`)
      return
    }

    setSaving(true)
    const { error: err } = await supabase.from('savings').insert([{
      member_id: form.member_id,
      amount: Number(form.amount),
      month: Number(form.month),
      year: Number(form.year),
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
          <div className="modal-title" style={{ fontSize: 22 }}>💵 Catat Setoran Baru</div>
          <div className="modal-subtitle">Input data tabungan bulanan anggota</div>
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

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Bulan</label>
                    <select
                      id="select-month"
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
                      id="input-year"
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
                  <label className="form-label">Jumlah Tabungan (Rp)</label>
                  <div className="currency-input-wrapper">
                    <span className="currency-prefix">Rp</span>
                    <input
                      id="input-amount"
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
                    id="input-note"
                    className="form-input"
                    type="text"
                    placeholder="Contoh: Tunai, Transfer BCA, dll."
                    value={form.note}
                    onChange={(e) => setForm({ ...form, note: e.target.value })}
                  />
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
