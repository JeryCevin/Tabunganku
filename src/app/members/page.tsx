'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { supabase, type Member, type Saving } from '@/lib/supabase'

function formatRupiah(num: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(num)
}

export default function MembersPage() {
  const [members, setMembers] = useState<Member[]>([])
  const [savings, setSavings] = useState<Saving[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [newName, setNewName] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)

  useEffect(() => {
    fetchData()
  }, [])

  async function fetchData() {
    const [{ data: m }, { data: s }] = await Promise.all([
      supabase.from('members').select('*').order('created_at', { ascending: true }),
      supabase.from('savings').select('*'),
    ])
    setMembers(m || [])
    setSavings(s || [])
    setLoading(false)
  }

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault()
    if (!newName.trim()) return
    setSaving(true)
    setError('')

    const { error: err } = await supabase
      .from('members')
      .insert([{ name: newName.trim() }])

    if (err) {
      setError(err.message)
    } else {
      setNewName('')
      setShowModal(false)
      fetchData()
    }
    setSaving(false)
  }

  async function handleDelete(id: string) {
    const { error: err } = await supabase.from('members').delete().eq('id', id)
    if (!err) {
      fetchData()
      setDeleteConfirm(null)
    }
  }

  function getMemberTotal(memberId: string) {
    return savings
      .filter((s) => s.member_id === memberId)
      .reduce((sum, s) => sum + Number(s.amount), 0)
  }

  function getMemberInitial(name: string) {
    return name.charAt(0).toUpperCase()
  }

  if (loading) {
    return (
      <div className="loading-spinner">
        <div className="spinner"></div>
      </div>
    )
  }

  return (
    <div className="animate-fadein">
      <div className="section-header">
        <div>
          <h1 className="page-title">Anggota</h1>
          <p className="page-subtitle">{members.length} anggota terdaftar</p>
        </div>
        <button id="btn-add-member" className="btn btn-primary" onClick={() => setShowModal(true)}>
          ➕ Tambah Anggota
        </button>
      </div>

      {members.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">👥</div>
          <div className="empty-title">Belum ada anggota</div>
          <p className="empty-desc">Tambahkan anggota pertama untuk mulai mencatat tabungan</p>
          <button className="btn btn-primary" style={{ marginTop: 20 }} onClick={() => setShowModal(true)}>
            Tambah Anggota Pertama
          </button>
        </div>
      ) : (
        <div className="member-grid">
          {members.map((m) => (
            <div key={m.id} className="member-card">
              <div className="member-avatar">{getMemberInitial(m.name)}</div>
              <Link href={`/members/${m.id}`} style={{ flex: 1, textDecoration: 'none' }}>
                <div className="member-info">
                  <div className="member-name">{m.name}</div>
                  <div className="member-meta">
                    Total: <strong style={{ color: 'var(--accent-green-light)' }}>{formatRupiah(getMemberTotal(m.id))}</strong>
                  </div>
                </div>
              </Link>
              <div className="member-actions">
                <Link href={`/members/${m.id}`} className="btn btn-secondary btn-sm">
                  Detail
                </Link>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={(e) => { e.stopPropagation(); setDeleteConfirm(m.id) }}
                >
                  🗑️
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Member Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal animate-slideup" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Tambah Anggota Baru</div>
              <div className="modal-subtitle">Isi nama lengkap anggota penabung</div>
            </div>
            <form onSubmit={handleAddMember}>
              {error && <div className="alert alert-error">⚠️ {error}</div>}
              <div className="form-group">
                <label className="form-label">Nama Anggota</label>
                <input
                  id="input-member-name"
                  className="form-input"
                  type="text"
                  placeholder="Contoh: Budi Santoso"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  autoFocus
                  required
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Batal
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? '⏳ Menyimpan...' : '✅ Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
          <div className="modal animate-slideup" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Hapus Anggota?</div>
              <div className="modal-subtitle">
                Semua data tabungan anggota ini juga akan dihapus. Tindakan ini tidak bisa dibatalkan.
              </div>
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setDeleteConfirm(null)}>Batal</button>
              <button className="btn btn-danger" onClick={() => handleDelete(deleteConfirm)}>🗑️ Hapus</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
