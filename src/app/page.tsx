'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  supabase,
  MONTHS,
  SAVING_PERIOD_MONTHS,
  getCurrentPeriod,
  getYearForMonth,
  getPeriodLabel,
  isInSavingPeriod,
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

export default function DashboardPage() {
  const [members, setMembers] = useState<Member[]>([])
  const [savings, setSavings] = useState<Saving[]>([])
  const [loading, setLoading] = useState(true)

  const now = new Date()
  const currentMonth = now.getMonth() + 1
  const currentYear = now.getFullYear()
  const period = getCurrentPeriod()
  const inPeriod = isInSavingPeriod()

  useEffect(() => {
    async function fetchData() {
      const [{ data: membersData }, { data: savingsData }] = await Promise.all([
        supabase.from('members').select('*').order('created_at', { ascending: true }),
        supabase.from('savings').select('*'),
      ])
      setMembers(membersData || [])
      setSavings(savingsData || [])
      setLoading(false)
    }
    fetchData()
  }, [])

  const totalSavings = savings.reduce((sum, s) => sum + Number(s.amount), 0)
  const totalMembers = members.length

  // Setoran bulan ini (hanya jika bulan ini ada dalam siklus)
  const paidThisMonth = inPeriod
    ? savings.filter((s) => {
        const expectedYear = getYearForMonth(currentMonth, period)
        return s.month === currentMonth && s.year === expectedYear
      })
    : []
  const paidMemberIds = new Set(paidThisMonth.map((s) => s.member_id))
  const paidCount = paidMemberIds.size
  const unpaidCount = inPeriod ? totalMembers - paidCount : 0
  const thisMonthTotal = paidThisMonth.reduce((sum, s) => sum + Number(s.amount), 0)

  // Hitung total per periode aktif
  const periodSavings = savings.filter((s) => {
    const year = getYearForMonth(s.month, period)
    return (
      SAVING_PERIOD_MONTHS.includes(s.month) &&
      ((s.month >= 5 && s.year === period.startYear) ||
        (s.month <= 2 && s.year === period.endYear))
    )
  })
  const periodTotal = periodSavings.reduce((sum, s) => sum + Number(s.amount), 0)

  if (loading) {
    return (
      <div className="loading-spinner">
        <div className="spinner"></div>
      </div>
    )
  }

  return (
    <div className="animate-fadein">
      {/* Hero */}
      <div className="hero-gradient">
        <div className="page-header" style={{ marginBottom: 0 }}>
          <p style={{ fontSize: 13, color: 'var(--accent-green)', fontWeight: 600, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            {getPeriodLabel(period)}
          </p>
          <h1 className="page-title" style={{ fontSize: 32 }}>Dashboard Nabungbyfanny</h1>
          <p className="page-subtitle">Pantau perkembangan tabungan bersama secara real-time</p>

          {/* Banner off-season */}
          {!inPeriod && (
            <div style={{
              marginTop: 16,
              background: 'rgba(219,39,119,0.08)',
              border: '1px solid rgba(219,39,119,0.2)',
              borderRadius: 'var(--radius-sm)',
              padding: '10px 14px',
              fontSize: 13,
              color: 'var(--accent-green-dark)',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}>
              ⏸️ Sekarang di luar periode tabungan. Setoran aktif kembali mulai <strong>Mei {period.startYear}</strong>.
            </div>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon blue">💰</div>
          <div className="total-amount">{formatRupiah(totalSavings)}</div>
          <div className="stat-label">Total Semua Tabungan</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon purple">💗</div>
          <div className="stat-value">{formatRupiah(periodTotal)}</div>
          <div className="stat-label">Terkumpul Periode Ini</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green">✅</div>
          <div className="stat-value" style={{ color: 'var(--accent-green)' }}>
            {inPeriod ? paidCount : '—'}
          </div>
          <div className="stat-label">Sudah Setor Bulan Ini</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon amber">⏳</div>
          <div className="stat-value" style={{ color: 'var(--accent-amber)' }}>
            {inPeriod ? unpaidCount : '—'}
          </div>
          <div className="stat-label">Belum Setor Bulan Ini</div>
        </div>
      </div>

      <div className="dashboard-grid">
        {/* Status Bulan Ini */}
        <div className="card section-gap">
          <div className="card-header">
            <span className="card-title">
              {inPeriod ? `Status ${MONTHS[currentMonth - 1]} ${currentYear}` : 'Status Bulan Ini'}
            </span>
            {inPeriod && (
              <span className="badge badge-blue">{paidCount}/{totalMembers}</span>
            )}
          </div>

          {!inPeriod ? (
            <div className="empty-state" style={{ padding: '24px' }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>⏸️</div>
              <p style={{ fontSize: 14, color: 'var(--text-muted)', textAlign: 'center' }}>
                Periode tabungan tidak aktif di bulan {MONTHS[currentMonth - 1]}.<br />
                Aktif kembali Mei–Februari.
              </p>
            </div>
          ) : members.length === 0 ? (
            <div className="empty-state" style={{ padding: '24px' }}>
              <p className="empty-desc">Belum ada anggota</p>
            </div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Nama</th>
                    <th>Status</th>
                    <th>Jumlah</th>
                  </tr>
                </thead>
                <tbody>
                  {members.map((m) => {
                    const paid = paidThisMonth.find((s) => s.member_id === m.id)
                    return (
                      <tr key={m.id}>
                        <td>
                          <Link href={`/members/${m.id}`} style={{ color: 'var(--text-primary)', textDecoration: 'none', fontWeight: 600 }}>
                            {m.name}
                          </Link>
                        </td>
                        <td>
                          {paid ? (
                            <span className="badge badge-green">✓ Sudah</span>
                          ) : (
                            <span className="badge badge-red">✗ Belum</span>
                          )}
                        </td>
                        <td style={{ color: paid ? 'var(--accent-green)' : 'var(--text-muted)' }}>
                          {paid ? formatRupiah(paid.amount) : '—'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          {inPeriod && totalMembers > 0 && (
            <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                <span style={{ color: 'var(--text-muted)' }}>Total terkumpul bulan ini</span>
                <span style={{ color: 'var(--accent-green)', fontWeight: 700 }}>{formatRupiah(thisMonthTotal)}</span>
              </div>
              <div className="progress-bar" style={{ marginTop: 10 }}>
                <div className="progress-fill" style={{ width: totalMembers > 0 ? `${(paidCount / totalMembers) * 100}%` : '0%' }}></div>
              </div>
            </div>
          )}
        </div>

        {/* Setoran Terakhir */}
        <div className="card section-gap">
          <div className="card-header">
            <span className="card-title">Setoran Terakhir</span>
            <Link href="/savings" className="btn btn-secondary btn-sm">Lihat Semua</Link>
          </div>
          {savings.length === 0 ? (
            <div className="empty-state" style={{ padding: '24px' }}>
              <p className="empty-desc">Belum ada setoran</p>
            </div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Anggota</th>
                    <th>Periode</th>
                    <th>Jumlah</th>
                  </tr>
                </thead>
                <tbody>
                  {savings
                    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                    .slice(0, 8)
                    .map((s) => {
                      const member = members.find((m) => m.id === s.member_id)
                      return (
                        <tr key={s.id}>
                          <td><strong>{member?.name || '—'}</strong></td>
                          <td style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                            {MONTHS[s.month - 1]} {s.year}
                          </td>
                          <td style={{ color: 'var(--accent-green)', fontWeight: 600 }}>
                            {formatRupiah(s.amount)}
                          </td>
                        </tr>
                      )
                    })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">Aksi Cepat</span>
        </div>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Link href="/members" className="btn btn-secondary">
            👥 Kelola Anggota
          </Link>
          <Link href="/savings/new" className="btn btn-primary">
            ➕ Catat Setoran Baru
          </Link>
        </div>
      </div>
    </div>
  )
}
