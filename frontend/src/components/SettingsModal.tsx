import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api.service';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type Section = 'appearance' | 'security' | 'notifications' | 'about';

const NAV: { id: Section; label: string; icon: React.ReactNode }[] = [
  {
    id: 'appearance',
    label: 'Apparence',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
      </svg>
    ),
  },
  {
    id: 'security',
    label: 'Sécurité',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
      </svg>
    ),
  },
  {
    id: 'notifications',
    label: 'Notifications',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
      </svg>
    ),
  },
  {
    id: 'about',
    label: 'À propos',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
];

function Toggle({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button
      onClick={onChange}
      className={`relative w-11 h-6 rounded-full transition-colors duration-200 focus:outline-none ${
        checked ? 'bg-emerald-500' : 'bg-slate-200'
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform duration-200 ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

export default function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const { user } = useAuth();
  const [section, setSection] = useState<Section>('appearance');

  const [theme, setTheme] = useState('light');
  const [dateFormat, setDateFormat] = useState('DD/MM/YYYY');
  const [currency, setCurrency] = useState('MAD');
  const [compactView, setCompactView] = useState(false);

  const [notif, setNotif] = useState({ push: true, email: true, autoSave: true });

  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' });
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);

  const [saved, setSaved] = useState(false);

  const applyTheme = useCallback((t: string) => {
    const root = document.documentElement;
    if (t === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    root.setAttribute('data-theme', t);
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('appSettings');
      if (raw) {
        const p = JSON.parse(raw);
        if (p.theme) setTheme(p.theme);
        if (p.dateFormat) setDateFormat(p.dateFormat);
        if (p.currency) setCurrency(p.currency);
        if (p.compactView !== undefined) setCompactView(p.compactView);
        if (p.notifications) setNotif(p.notifications);
        applyTheme(p.theme ?? 'light');
      }
    } catch { /* ignore */ }
  }, [applyTheme]);

  const handleSave = () => {
    const payload = { theme, dateFormat, currency, compactView, notifications: notif };
    try { localStorage.setItem('appSettings', JSON.stringify(payload)); } catch { /* ignore */ }
    applyTheme(theme);
    setSaved(true);
    setTimeout(() => { setSaved(false); onClose(); }, 900);
  };

  const handleChangePassword = async () => {
    setPwError('');
    if (!pwForm.current || !pwForm.next || !pwForm.confirm) {
      setPwError('Tous les champs sont requis.');
      return;
    }
    if (pwForm.next.length < 8) {
      setPwError('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    if (pwForm.next !== pwForm.confirm) {
      setPwError('Les nouveaux mots de passe ne correspondent pas.');
      return;
    }
    setPwLoading(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword: pwForm.current,
        newPassword: pwForm.next,
      });
      setPwSuccess(true);
      setPwForm({ current: '', next: '', confirm: '' });
      setTimeout(() => setPwSuccess(false), 3000);
    } catch (e: unknown) {
      const err = e as { response?: { data?: { error?: string } }; message?: string };
      setPwError(err.response?.data?.error ?? err.message ?? 'Erreur lors du changement de mot de passe');
    } finally {
      setPwLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      {/* Panel */}
      <div className="relative z-10 w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">

        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-blue-950 px-6 py-4 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <div>
              <h2 className="text-white font-semibold text-sm leading-tight">Paramètres</h2>
              <p className="text-slate-400 text-xs">{user?.firstName} {user?.lastName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body: sidebar + content */}
        <div className="flex flex-1 overflow-hidden min-h-0">

          {/* Sidebar */}
          <nav className="w-44 flex-shrink-0 bg-slate-50 border-r border-slate-100 py-3">
            {NAV.map(item => (
              <button
                key={item.id}
                onClick={() => setSection(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-2.5 text-left text-sm font-medium transition-colors ${
                  section === item.id
                    ? 'text-blue-700 bg-blue-50 border-r-2 border-blue-600'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <span className={section === item.id ? 'text-blue-600' : 'text-slate-400'}>{item.icon}</span>
                {item.label}
              </button>
            ))}
          </nav>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">

            {/* ── Apparence ── */}
            {section === 'appearance' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Thème</h3>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { value: 'light', label: 'Clair', desc: 'Interface lumineuse' },
                      { value: 'dark',  label: 'Sombre', desc: 'Interface sombre' },
                      { value: 'auto',  label: 'Système', desc: 'Suit l\'OS' },
                    ].map(opt => (
                      <button
                        key={opt.value}
                        onClick={() => setTheme(opt.value)}
                        className={`p-3 rounded-xl border-2 text-left transition-all ${
                          theme === opt.value
                            ? 'border-blue-600 bg-blue-50'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <div className="w-8 h-5 rounded mb-2 border border-slate-200 overflow-hidden">
                          {opt.value === 'light' && <div className="w-full h-full bg-white" />}
                          {opt.value === 'dark' && <div className="w-full h-full bg-slate-900" />}
                          {opt.value === 'auto' && <div className="w-full h-full bg-gradient-to-r from-white to-slate-900" />}
                        </div>
                        <p className={`text-xs font-semibold ${theme === opt.value ? 'text-blue-700' : 'text-slate-700'}`}>{opt.label}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">{opt.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Format de date</label>
                    <select
                      value={dateFormat}
                      onChange={e => setDateFormat(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 bg-white text-slate-800"
                    >
                      <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                      <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                      <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Devise</label>
                    <select
                      value={currency}
                      onChange={e => setCurrency(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 bg-white text-slate-800"
                    >
                      <option value="MAD">MAD — Dirham</option>
                      <option value="EUR">EUR — Euro</option>
                      <option value="USD">USD — Dollar</option>
                      <option value="GBP">GBP — Livre</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-between py-3 border-t border-slate-100">
                  <div>
                    <p className="text-sm font-medium text-slate-800">Vue compacte</p>
                    <p className="text-xs text-slate-500 mt-0.5">Réduire l'espacement pour afficher plus d'éléments</p>
                  </div>
                  <Toggle checked={compactView} onChange={() => setCompactView(v => !v)} />
                </div>
              </div>
            )}

            {/* ── Sécurité ── */}
            {section === 'security' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">Changer le mot de passe</h3>

                  {pwSuccess && (
                    <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm px-4 py-3 rounded-xl mb-4">
                      <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      Mot de passe mis à jour avec succès.
                    </div>
                  )}

                  {pwError && (
                    <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl mb-4">
                      <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      {pwError}
                    </div>
                  )}

                  <div className="space-y-3">
                    {[
                      { key: 'current', label: 'Mot de passe actuel', placeholder: '••••••••' },
                      { key: 'next', label: 'Nouveau mot de passe', placeholder: 'Min. 8 caractères' },
                      { key: 'confirm', label: 'Confirmer le nouveau mot de passe', placeholder: '••••••••' },
                    ].map(f => (
                      <div key={f.key}>
                        <label className="block text-xs font-medium text-slate-600 mb-1">{f.label}</label>
                        <input
                          type="password"
                          value={pwForm[f.key as keyof typeof pwForm]}
                          onChange={e => { setPwError(''); setPwForm(p => ({ ...p, [f.key]: e.target.value })) }}
                          placeholder={f.placeholder}
                          className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 bg-white text-slate-800 placeholder:text-slate-300"
                        />
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={handleChangePassword}
                    disabled={pwLoading}
                    className="mt-4 w-full py-2.5 bg-slate-900 text-white text-sm font-semibold rounded-xl hover:bg-slate-800 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
                  >
                    {pwLoading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Mise à jour...
                      </>
                    ) : (
                      <>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                        </svg>
                        Mettre à jour le mot de passe
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* ── Notifications ── */}
            {section === 'notifications' && (
              <div className="space-y-1">
                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Préférences</h3>
                {[
                  { key: 'push', label: 'Notifications dans l\'application', desc: 'Alertes temps réel sur les changements de statut' },
                  { key: 'email', label: 'Notifications par email', desc: 'Résumé quotidien et alertes critiques envoyés par email' },
                  { key: 'autoSave', label: 'Sauvegarde automatique', desc: 'Enregistrer automatiquement les modifications en cours' },
                ].map(item => (
                  <div key={item.key} className="flex items-start justify-between py-4 border-b border-slate-100 last:border-0">
                    <div className="flex-1 mr-4">
                      <p className="text-sm font-medium text-slate-800">{item.label}</p>
                      <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{item.desc}</p>
                    </div>
                    <Toggle
                      checked={notif[item.key as keyof typeof notif]}
                      onChange={() => setNotif(n => ({ ...n, [item.key]: !n[item.key as keyof typeof n] }))}
                    />
                  </div>
                ))}
              </div>
            )}

            {/* ── À propos ── */}
            {section === 'about' && (
              <div className="space-y-4">
                <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 via-cyan-500 to-blue-600 flex items-center justify-center shadow-md flex-shrink-0">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-bold text-slate-900 text-sm">l'Atelier digital</p>
                    <p className="text-xs text-slate-500">Excellence &amp; Précision</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: 'Version', value: '1.0.0 — Production' },
                    { label: 'Mise à jour', value: 'Mai 2026' },
                    { label: 'Licence', value: 'Entreprise' },
                    { label: 'Rôle', value: user?.role ?? '—' },
                  ].map(row => (
                    <div key={row.label} className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">{row.label}</p>
                      <p className="text-sm font-semibold text-slate-800 mt-1">{row.value}</p>
                    </div>
                  ))}
                </div>

                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Support</p>
                  <p className="text-sm text-slate-700">
                    Pour toute assistance technique, contactez votre administrateur système.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        {section !== 'security' && section !== 'about' && (
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50 flex-shrink-0">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm text-slate-600 hover:text-slate-900 font-medium border border-slate-200 rounded-xl hover:bg-white transition-colors"
            >
              Annuler
            </button>
            <button
              onClick={handleSave}
              disabled={saved}
              className={`px-5 py-2 text-sm font-semibold rounded-xl transition-all flex items-center gap-2 ${
                saved
                  ? 'bg-emerald-500 text-white'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              {saved ? (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Enregistré
                </>
              ) : (
                'Enregistrer'
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
