import { useState, useEffect } from 'react'
import { Project } from '../types'
import { useAuth } from '../context/AuthContext'

type ViewType = 'kanban' | 'projectList' | 'projectManagement' | 'dashboard' | 'reports' | 'stock' | 'predictions' | 'users'

interface HeaderProps {
  projects: Project[]
  selectedProjectId: string | null
  searchQuery: string
  currentView: ViewType
  onProjectChange: (projectId: string | null) => void
  onSearchChange: (query: string) => void
  onViewChange: (view: ViewType) => void
  onNewProject: () => void
  onOpenSettings: () => void
  pendingSyncCount: number
}

const NAV_ITEMS = [
  {
    view: 'dashboard' as ViewType,
    label: 'Dashboard',
    roles: 'all',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 5a1 1 0 011-1h4a1 1 0 011 1v5a1 1 0 01-1 1H5a1 1 0 01-1-1V5zm10 0a1 1 0 011-1h4a1 1 0 011 1v2a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zm10-3a1 1 0 011-1h4a1 1 0 011 1v7a1 1 0 01-1 1h-4a1 1 0 01-1-1v-7z" />
      </svg>
    ),
    activeGlow: 'shadow-blue-500/40',
    activeBg: 'from-blue-500 to-cyan-500',
  },
  {
    view: 'kanban' as ViewType,
    label: 'Kanban',
    roles: 'all',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
      </svg>
    ),
    activeGlow: 'shadow-violet-500/40',
    activeBg: 'from-violet-500 to-purple-600',
  },
  {
    view: 'projectList' as ViewType,
    label: 'Projets',
    roles: 'canManage',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
      </svg>
    ),
    activeGlow: 'shadow-slate-400/40',
    activeBg: 'from-slate-500 to-slate-600',
  },
  {
    view: 'stock' as ViewType,
    label: 'Stock',
    roles: 'notTech',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
      </svg>
    ),
    activeGlow: 'shadow-amber-500/40',
    activeBg: 'from-amber-500 to-orange-500',
  },
  {
    view: 'predictions' as ViewType,
    label: 'Prédictions',
    roles: 'notTech',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
    activeGlow: 'shadow-indigo-500/40',
    activeBg: 'from-indigo-500 to-blue-600',
  },
  {
    view: 'reports' as ViewType,
    label: 'Rapports',
    roles: 'notTech',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    ),
    activeGlow: 'shadow-teal-500/40',
    activeBg: 'from-teal-500 to-emerald-600',
  },
  {
    view: 'users' as ViewType,
    label: 'Utilisateurs',
    roles: 'admin',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
    activeGlow: 'shadow-rose-500/40',
    activeBg: 'from-rose-500 to-red-600',
  },
]

const ROLE_META = {
  ADMIN:       { label: 'Admin',       dot: 'bg-red-400',     badge: 'text-red-300 bg-red-500/15 border-red-400/25' },
  CHEF_PROJET: { label: 'Chef Projet', dot: 'bg-blue-400',    badge: 'text-blue-300 bg-blue-500/15 border-blue-400/25' },
  TECHNICIEN:  { label: 'Technicien',  dot: 'bg-emerald-400', badge: 'text-emerald-300 bg-emerald-500/15 border-emerald-400/25' },
}

export default function Header({
  projects, selectedProjectId, searchQuery, currentView,
  onProjectChange, onSearchChange, onViewChange, onNewProject, onOpenSettings, pendingSyncCount,
}: HeaderProps) {
  const { user, logout, isAdmin, canManageProjects, isTechnicien } = useAuth()
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const role = (user?.role ?? 'TECHNICIEN') as keyof typeof ROLE_META
  const roleMeta = ROLE_META[role]
  const initials = user ? `${user.firstName[0]}${user.lastName[0]}` : '?'

  const visibleNav = NAV_ITEMS.filter(item => {
    if (item.roles === 'admin') return isAdmin
    if (item.roles === 'canManage') return canManageProjects
    if (item.roles === 'notTech') return !isTechnicien
    return true
  })

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 ${
        scrolled
          ? 'bg-slate-950/95 backdrop-blur-xl shadow-2xl shadow-black/30 border-b border-white/5'
          : 'bg-gradient-to-r from-slate-900 via-slate-900 to-blue-950 border-b border-white/8'
      }`}
    >
      {/* Subtle top accent line */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-blue-500/60 to-transparent" />

      <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center h-[60px] gap-4">

          {/* ── LEFT: Brand ───────────────────────────────────────── */}
          <div className="flex items-center gap-3 flex-shrink-0">
            <div className="relative w-9 h-9 flex-shrink-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 via-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/30">
                <svg className="w-[18px] h-[18px] text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                </svg>
              </div>
              {/* Glow pulse on logo */}
              <div className="absolute inset-0 rounded-xl bg-blue-500/20 blur-md animate-pulse" />
            </div>
            <div className="hidden sm:block">
              <p className="text-white font-bold text-[15px] leading-tight tracking-tight">l'Atelier digital</p>
              <p className="text-blue-400/80 text-[10px] font-medium tracking-widest uppercase">Excellence & Précision</p>
            </div>
          </div>

          {/* ── CENTER: Nav ───────────────────────────────────────── */}
          <nav className="flex-1 flex items-center justify-center">
            <div className="flex items-center gap-0.5">
              {visibleNav.map(item => {
                const active = currentView === item.view
                return (
                  <button
                    key={item.view}
                    onClick={() => onViewChange(item.view)}
                    title={item.label}
                    className={`relative group flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200 whitespace-nowrap
                      ${active
                        ? `bg-gradient-to-br ${item.activeBg} text-white shadow-lg ${item.activeGlow}`
                        : 'text-slate-400 hover:text-white hover:bg-white/8'
                      }`}
                  >
                    <span className={`flex-shrink-0 transition-transform duration-200 ${active ? 'scale-110' : 'group-hover:scale-105'}`}>
                      {item.icon}
                    </span>
                    <span className="hidden md:inline">{item.label}</span>
                    {/* Active underline dot */}
                    {active && (
                      <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-white/60" />
                    )}
                  </button>
                )
              })}
            </div>
          </nav>

          {/* ── RIGHT: Actions + User ─────────────────────────────── */}
          <div className="flex items-center gap-3 flex-shrink-0 justify-end">

            {/* Sync badge */}
            {pendingSyncCount > 0 && (
              <div className="hidden sm:flex items-center gap-1 bg-amber-500/15 border border-amber-400/20 text-amber-300 text-xs font-semibold px-2.5 py-1.5 rounded-lg">
                <svg className="w-3 h-3 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                {pendingSyncCount}
              </div>
            )}

            {/* New project CTA */}
            {canManageProjects && (
              <button
                onClick={onNewProject}
                className="group flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white text-sm font-bold shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/50 hover:scale-[1.04] active:scale-[0.98] transition-all duration-200 whitespace-nowrap"
              >
                <svg className="w-4 h-4 group-hover:rotate-90 transition-transform duration-200 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                </svg>
                <span>Nouveau projet</span>
              </button>
            )}

            {/* User dropdown */}
            <div className="relative">
              <button
                onClick={() => setUserMenuOpen(o => !o)}
                className="flex items-center gap-3 px-3 py-2 rounded-xl bg-white/8 hover:bg-white/14 transition-all duration-200 group"
              >
                {/* Avatar */}
                <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-sm font-bold shadow-md flex-shrink-0">
                  {initials}
                  <span className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 ${roleMeta.dot} rounded-full border-2 border-slate-900`} />
                </div>
                <div className="hidden sm:block text-left">
                  <p className="text-white text-sm font-bold leading-tight">{roleMeta.label}</p>
                </div>
                <svg
                  className={`w-4 h-4 text-white/50 transition-transform duration-200 ${userMenuOpen ? 'rotate-180' : ''}`}
                  fill="none" stroke="currentColor" viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {userMenuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setUserMenuOpen(false)} />
                  <div className="absolute right-0 top-full mt-2.5 w-60 bg-slate-900 border border-white/10 rounded-2xl shadow-2xl shadow-black/50 overflow-hidden z-50 backdrop-blur-xl">
                    {/* User info */}
                    <div className="px-4 py-3.5 border-b border-white/8">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-sm font-bold shadow-lg flex-shrink-0">
                          {initials}
                        </div>
                        <div className="min-w-0">
                          <p className="text-white font-semibold text-sm truncate">{user?.firstName} {user?.lastName}</p>
                          <p className="text-slate-400 text-xs truncate">{user?.email}</p>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="p-2">
                      {canManageProjects && (
                        <button
                          onClick={() => { setUserMenuOpen(false); onNewProject() }}
                          className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-emerald-400 hover:bg-emerald-500/10 rounded-xl transition-colors font-medium sm:hidden"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                          </svg>
                          Nouveau projet
                        </button>
                      )}
                      <button
                        onClick={() => { setUserMenuOpen(false); onOpenSettings() }}
                        className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-slate-300 hover:bg-white/8 rounded-xl transition-colors font-medium"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        Paramètres
                      </button>
                      <div className="my-1 border-t border-white/8" />
                      <button
                        onClick={() => { setUserMenuOpen(false); logout() }}
                        className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-red-400 hover:bg-red-500/10 rounded-xl transition-colors font-medium"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                        Se déconnecter
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* ── Filter bar — kanban only ────────────────────────────── */}
        {currentView === 'kanban' && (
          <div className="flex flex-wrap gap-3 items-end pb-3 border-t border-white/5 pt-3">
            <div className="flex-1 min-w-[200px]">
              <label className="text-slate-400 text-[11px] font-semibold mb-1.5 flex items-center gap-1.5 uppercase tracking-wider">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                </svg>
                Filtrer par projet
              </label>
              <select
                value={selectedProjectId || ''}
                onChange={e => onProjectChange(e.target.value || null)}
                className="w-full px-3 py-2 rounded-xl border border-white/8 focus:outline-none focus:ring-2 focus:ring-blue-500/40 bg-white/6 text-white text-sm [&>option]:text-slate-900 [&>option]:bg-white"
              >
                <option value="">Tous les projets</option>
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.name} — {p.clientName}</option>
                ))}
              </select>
            </div>

            <div className="flex-1 min-w-[240px]">
              <label className="text-slate-400 text-[11px] font-semibold mb-1.5 flex items-center gap-1.5 uppercase tracking-wider">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                Rechercher
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Désignation, finition..."
                  value={searchQuery}
                  onChange={e => onSearchChange(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 rounded-xl border border-white/8 focus:outline-none focus:ring-2 focus:ring-blue-500/40 bg-white/6 text-white text-sm placeholder:text-slate-500"
                />
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                {searchQuery && (
                  <button onClick={() => onSearchChange('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
            </div>

            {(selectedProjectId || searchQuery) && (
              <button
                onClick={() => { onProjectChange(null); onSearchChange('') }}
                className="px-3 py-2 rounded-xl bg-white/6 hover:bg-white/12 text-slate-400 hover:text-white text-sm font-medium flex items-center gap-1.5 border border-white/8 transition-all"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
                Effacer
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  )
}
