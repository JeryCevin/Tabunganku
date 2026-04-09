import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type Member = {
  id: string
  name: string
  created_at: string
}

export type Saving = {
  id: string
  member_id: string
  amount: number
  month: number
  year: number
  note: string | null
  created_at: string
  members?: Member
}

export const MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
]

// Siklus tabungan: Mei (5) s.d. Februari (2) tahun berikutnya
export const SAVING_PERIOD_MONTHS = [5, 6, 7, 8, 9, 10, 11, 12, 1, 2]

export type Period = { startYear: number; endYear: number }

/** Tentukan periode aktif berdasarkan tanggal hari ini */
export function getCurrentPeriod(): Period {
  const now = new Date()
  const m = now.getMonth() + 1
  const y = now.getFullYear()
  if (m >= 5) return { startYear: y, endYear: y + 1 }  // Mei–Des
  if (m <= 2) return { startYear: y - 1, endYear: y }  // Jan–Feb
  return { startYear: y, endYear: y + 1 }               // Mar–Apr: tampilkan periode mendatang
}

/** Ambil tahun yang benar untuk bulan setoran */
export function getYearForMonth(month: number, period: Period): number {
  return month >= 5 ? period.startYear : period.endYear
}

/** Label periode, misal: "Mei 2025 – Februari 2026" */
export function getPeriodLabel(period: Period): string {
  return `Mei ${period.startYear} – Februari ${period.endYear}`
}

/** Apakah bulan ini ada dalam siklus tabungan? */
export function isInSavingPeriod(): boolean {
  const m = new Date().getMonth() + 1
  return SAVING_PERIOD_MONTHS.includes(m)
}
