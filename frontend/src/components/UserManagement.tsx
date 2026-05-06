import { useState, useEffect } from 'react'
import api from '../services/api.service'
import { useAuth, UserRole, AuthUser } from '../context/AuthContext'

interface UserRecord {
  id: string
  email: string
  firstName: string
  lastName: string
  role: UserRole
  isActive: boolean
  createdAt: string
}

const ROLE_META: Record<UserRole, { label: string; color: string; bg: string }> = {
  ADMIN: { label: 'Administrateur', color: 'text-red-700', bg: 'bg-red-100 border-red-200' },
  CHEF_PROJET: { label: 'Chef de Projet', color: 'text-blue-700', bg: 'bg-blue-100 border-blue-200' },
  TECHNICIEN: { label: 'Technicien', color: 'text-emerald-700', bg: 'bg-emerald-100 border-emerald-200' },
}

function RoleBadge({ role }: { role: UserRole }) {
  const m = ROLE_META[role]
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${m.bg} ${m.color}`}>
      {m.label}
    </span>
  )
}

function initials(u: UserRecord) {
  return `${u.firstName[0]}${u.lastName[0]}`.toUpperCase()
}

const avatarColors: Record<UserRole, string> = {
  ADMIN: 'bg-gradient-to-br from-red-500 to-pink-600',
  CHEF_PROJET: 'bg-gradient-to-br from-blue-500 to-cyan-600',
  TECHNICIEN: 'bg-gradient-to-br from-emerald-500 to-teal-600',
}

interface FormState {
  email: string
  firstName: string
  lastName: string
  role: UserRole
  password: string
}

const emptyForm: FormState = { email: '', firstName: '', lastName: '', role: 'TECHNICIEN', password: '' }

export default function UserManagement() {
  const { user: me } = useAuth()
  const [users, setUsers] = useState<UserRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editTarget, setEditTarget] = useState<UserRecord | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [resetTarget, setResetTarget] = useState<UserRecord | null>(null)
  const [newPw, setNewPw] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const load = async () => {
    try {
      setLoading(true)
      const { data } = await api.get<UserRecord[]>('/users')
      setUsers(data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const flash = (msg: string, isError = false) => {
    if (isError) { setError(msg); setTimeout(() => setError(''), 4000) }
    else { setSuccess(msg); setTimeout(() => setSuccess(''), 3000) }
  }

  const openCreate = () => { setEditTarget(null); setForm(emptyForm); setShowForm(true) }
  const openEdit = (u: UserRecord) => {
    setEditTarget(u)
    setForm({ email: u.email, firstName: u.firstName, lastName: u.lastName, role: u.role, password: '' })
    setShowForm(true)
  }
  const closeForm = () => { setShowForm(false); setEditTarget(null); setForm(emptyForm) }

  const handleSave = async () => {
    if (!form.firstName || !form.lastName || !form.email || !form.role) {
      flash('Tous les champs sont requis', true); return
    }
    if (!editTarget && form.password.length < 6) {
      flash('Mot de passe trop court (min 6 caractères)', true); return
    }
    setSaving(true)
    try {
      if (editTarget) {
        const { data } = await api.put<UserRecord>(`/users/${editTarget.id}`, {
          firstName: form.firstName, lastName: form.lastName, role: form.role,
        })
        setUsers(prev => prev.map(u => u.id === data.id ? data : u))
        flash('Utilisateur mis à jour')
      } else {
        const { data } = await api.post<UserRecord>('/users', form)
        setUsers(prev => [data, ...prev])
        flash('Utilisateur créé')
      }
      closeForm()
    } catch (e: unknown) {
      flash((e as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Erreur', true)
    } finally {
      setSaving(false)
    }
  }

  const toggleActive = async (u: UserRecord) => {
    try {
      const { data } = await api.put<UserRecord>(`/users/${u.id}`, { isActive: !u.isActive })
      setUsers(prev => prev.map(x => x.id === data.id ? data : x))
      flash(data.isActive ? 'Compte activé' : 'Compte désactivé')
    } catch (e: unknown) {
      flash((e as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Erreur', true)
    }
  }

  const handleDelete = async (u: UserRecord) => {
    if (!confirm(`Supprimer ${u.firstName} ${u.lastName} ?`)) return
    try {
      await api.delete(`/users/${u.id}`)
      setUsers(prev => prev.filter(x => x.id !== u.id))
      flash('Utilisateur supprimé')
    } catch (e: unknown) {
      flash((e as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Erreur', true)
    }
  }

  const handleResetPw = async () => {
    if (!resetTarget || newPw.length < 6) { flash('Minimum 6 caractères', true); return }
    setSaving(true)
    try {
      await api.put(`/users/${resetTarget.id}/reset-password`, { newPassword: newPw })
      flash('Mot de passe réinitialisé')
      setResetTarget(null); setNewPw('')
    } catch (e: unknown) {
      flash((e as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Erreur', true)
    } finally {
      setSaving(false)
    }
  }

  const isSelf = (u: UserRecord) => u.id === (me as AuthUser | null)?.id

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Gestion des utilisateurs</h2>
          <p className="text-slate-500 mt-1">{users.length} membre{users.length > 1 ? 's' : ''}</p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-cyan-600 text-white px-5 py-2.5 rounded-xl font-semibold text-sm hover:from-blue-700 hover:to-cyan-700 shadow-lg shadow-blue-500/25 transition-all"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Nouvel utilisateur
        </button>
      </div>

      {/* Alerts */}
      {error && (
        <div className="mb-4 flex items-center gap-2 text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          {error}
        </div>
      )}
      {success && (
        <div className="mb-4 flex items-center gap-2 text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-sm">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
          {success}
        </div>
      )}

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" /></div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="text-left px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Utilisateur</th>
                <th className="text-left px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Rôle</th>
                <th className="text-left px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Statut</th>
                <th className="text-right px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map(u => (
                <tr key={u.id} className={`transition-colors ${!u.isActive ? 'opacity-50' : 'hover:bg-slate-50'}`}>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl ${avatarColors[u.role]} flex items-center justify-center text-white font-bold text-sm flex-shrink-0`}>
                        {initials(u)}
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900 flex items-center gap-2">
                          {u.firstName} {u.lastName}
                          {isSelf(u) && <span className="text-xs text-slate-400 font-normal">(vous)</span>}
                        </p>
                        <p className="text-sm text-slate-500">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4"><RoleBadge role={u.role} /></td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${u.isActive ? 'text-emerald-700' : 'text-slate-400'}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${u.isActive ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                      {u.isActive ? 'Actif' : 'Inactif'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => openEdit(u)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Modifier">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                      </button>
                      <button onClick={() => { setResetTarget(u); setNewPw('') }} className="p-2 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors" title="Réinitialiser mot de passe">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" /></svg>
                      </button>
                      {!isSelf(u) && (
                        <button onClick={() => toggleActive(u)} className={`p-2 rounded-lg transition-colors ${u.isActive ? 'text-slate-400 hover:text-orange-600 hover:bg-orange-50' : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'}`} title={u.isActive ? 'Désactiver' : 'Activer'}>
                          {u.isActive ? (
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" /></svg>
                          ) : (
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                          )}
                        </button>
                      )}
                      {!isSelf(u) && (
                        <button onClick={() => handleDelete(u)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Supprimer">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create / Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <h3 className="text-lg font-bold text-slate-900 mb-5">{editTarget ? 'Modifier l\'utilisateur' : 'Nouvel utilisateur'}</h3>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Prénom</label>
                  <input value={form.firstName} onChange={e => setForm(f => ({ ...f, firstName: e.target.value }))} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Nom</label>
                  <input value={form.lastName} onChange={e => setForm(f => ({ ...f, lastName: e.target.value }))} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                <input type="email" value={form.email} disabled={!!editTarget} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm disabled:bg-slate-50 disabled:text-slate-400" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Rôle</label>
                <select value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value as UserRole }))} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm bg-white">
                  <option value="ADMIN">Administrateur</option>
                  <option value="CHEF_PROJET">Chef de Projet</option>
                  <option value="TECHNICIEN">Technicien</option>
                </select>
              </div>
              {!editTarget && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Mot de passe</label>
                  <input type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} placeholder="Minimum 6 caractères" className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm" />
                </div>
              )}
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={closeForm} className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-50 transition-colors">Annuler</button>
              <button onClick={handleSave} disabled={saving} className="flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-sm font-semibold hover:from-blue-700 hover:to-cyan-700 disabled:opacity-60 transition-all">
                {saving ? 'Enregistrement...' : editTarget ? 'Modifier' : 'Créer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <h3 className="text-lg font-bold text-slate-900 mb-1">Réinitialiser le mot de passe</h3>
            <p className="text-sm text-slate-500 mb-5">{resetTarget.firstName} {resetTarget.lastName}</p>
            <input type="password" value={newPw} onChange={e => setNewPw(e.target.value)} placeholder="Nouveau mot de passe (min 6 car.)" className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm mb-4" />
            <div className="flex gap-3">
              <button onClick={() => { setResetTarget(null); setNewPw('') }} className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-50 transition-colors">Annuler</button>
              <button onClick={handleResetPw} disabled={saving} className="flex-1 px-4 py-2.5 rounded-xl bg-amber-500 text-white text-sm font-semibold hover:bg-amber-600 disabled:opacity-60 transition-colors">
                {saving ? '...' : 'Réinitialiser'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
