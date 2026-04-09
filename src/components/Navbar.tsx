'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

export default function Navbar() {
  const pathname = usePathname()

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link href="/" className="navbar-brand">
          <div className="navbar-logo">🌸</div>
          <span className="navbar-title">Nabungbyfanny</span>
        </Link>
        <ul className="navbar-nav">
          <li>
            <Link href="/" className={`nav-link ${pathname === '/' ? 'active' : ''}`}>
              <span>📊</span>
              <span>Dashboard</span>
            </Link>
          </li>
          <li>
            <Link href="/members" className={`nav-link ${pathname.startsWith('/members') ? 'active' : ''}`}>
              <span>👥</span>
              <span>Anggota</span>
            </Link>
          </li>
          <li>
            <Link href="/savings" className={`nav-link ${pathname.startsWith('/savings') ? 'active' : ''}`}>
              <span>💵</span>
              <span>Setoran</span>
            </Link>
          </li>
        </ul>
      </div>
    </nav>
  )
}
