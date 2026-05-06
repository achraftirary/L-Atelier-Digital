import { useState, useMemo } from 'react';
import { Project } from '../types';
import api from '../services/api.service';

interface ReportsPageProps {
  projects: Project[];
  onGenerateProjectReport: (projectId: string) => Promise<void> | void;
  onGenerateUnitReport: (unitId: string) => Promise<void> | void;
  onGenerateProjectReportExcel: (projectId: string) => Promise<void> | void;
  onGenerateUnitReportExcel: (unitId: string) => Promise<void> | void;
}

export default function ReportsPage({
  projects,
  onGenerateProjectReport,
  onGenerateUnitReport,
  onGenerateProjectReportExcel,
  onGenerateUnitReportExcel,
}: ReportsPageProps) {
  const [search, setSearch] = useState('');
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [loadingStates, setLoadingStates] = useState<Record<string, boolean>>({});

  // ── État email ──────────────────────────────────────────────────────────────
  const [emailModal, setEmailModal] = useState<{
    type: 'project' | 'unit';
    id: string;
    name: string;
    format: 'pdf' | 'excel';
  } | null>(null);
  const [emailInput, setEmailInput] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailMessage, setEmailMessage] = useState('');
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailToast, setEmailToast] = useState<{ ok: boolean; msg: string } | null>(null);

  const openEmailModal = (
    type: 'project' | 'unit',
    id: string,
    name: string,
    format: 'pdf' | 'excel' = 'excel'
  ) => {
    setEmailInput('');
    setEmailSubject(
      type === 'project'
        ? `Rapport de production — ${name}`
        : `Rapport — ${name}`
    );
    setEmailMessage('Bonjour,\n\nVeuillez trouver ci-joint le rapport en pièce jointe.\n\nCordialement,\nSociété d\'Aménagement Luxe');
    setEmailModal({ type, id, name, format });
  };

  const closeEmailModal = () => {
    setEmailModal(null);
    setEmailInput('');
    setEmailSubject('');
    setEmailMessage('');
  };

  const sendEmail = async () => {
    if (!emailModal) return;
    setIsSendingEmail(true);
    try {
      const url =
        emailModal.type === 'project'
          ? `/projects/${emailModal.id}/send-report-email`
          : `/units/${emailModal.id}/send-report-email`;
      await api.post(url, {
        recipientEmail: emailInput,
        format: emailModal.format,
        subject: emailSubject.trim(),
        message: emailMessage.trim(),
      });
      setEmailToast({ ok: true, msg: `Email envoyé avec succès à ${emailInput}` });
      closeEmailModal();
    } catch (err: unknown) {
      const e = err as Error & { response?: { data?: { error?: string } } };
      setEmailToast({ ok: false, msg: e.response?.data?.error ?? e.message });
    } finally {
      setIsSendingEmail(false);
      setTimeout(() => setEmailToast(null), 6000);
    }
  };

  const filteredProjects = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.clientName.toLowerCase().includes(q)
    );
  }, [projects, search]);

  const totalUnits = projects.reduce((s, p) => s + (p.units?.length ?? 0), 0);

  const toggleExpand = (projectId: string) => {
    setExpandedProjects((prev) => {
      const next = new Set(prev);
      next.has(projectId) ? next.delete(projectId) : next.add(projectId);
      return next;
    });
  };

  const withLoading = async (key: string, fn: () => Promise<void> | void) => {
    setLoadingStates((prev) => ({ ...prev, [key]: true }));
    try { await fn(); } finally {
      setLoadingStates((prev) => ({ ...prev, [key]: false }));
    }
  };

  return (
    <div className="bg-slate-100 min-h-screen">

      {/* ── Sub-header ─────────────────────────────────────────── */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Rapports</h1>
              <p className="text-sm text-gray-500">
                {projects.length} projet{projects.length !== 1 ? 's' : ''} · {totalUnits} unité{totalUnits !== 1 ? 's' : ''}
              </p>
            </div>

            {/* Barre de recherche */}
            <div className="relative w-72">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                placeholder="Rechercher un projet ou client…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              {search && (
                <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Contenu ────────────────────────────────────────────── */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Légenде */}
        <div className="flex flex-wrap items-center gap-4 mb-6 p-4 bg-white border border-gray-200 rounded-lg text-sm text-gray-600">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-1 bg-red-50 text-red-700 rounded font-medium">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
              PDF
            </span>
            Rapport formaté pour impression / présentation client
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-1 bg-emerald-50 text-emerald-700 rounded font-medium">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
              Excel
            </span>
            Tableau coloré prêt à envoyer, avec statistiques
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-50 text-blue-700 rounded font-medium">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
              Email
            </span>
            Envoi direct avec pièce jointe au destinataire
          </div>
          <div className="ml-auto flex items-center gap-1.5 text-amber-700 bg-amber-50 px-3 py-1.5 rounded-lg">
            <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            Les observations internes ne sont jamais incluses
          </div>
        </div>

        {/* État vide */}
        {filteredProjects.length === 0 && (
          <div className="text-center py-20">
            <svg className="mx-auto w-16 h-16 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p className="mt-4 text-gray-500 font-medium">
              {search ? `Aucun projet ne correspond à "${search}"` : 'Aucun projet disponible'}
            </p>
          </div>
        )}

        {/* Liste des projets */}
        <div className="space-y-4">
          {filteredProjects.map((project) => {
            const isExpanded = expandedProjects.has(project.id);
            const unitCount = project.units?.length ?? 0;
            const itemCount = project.units?.reduce((s, u) => s + (u.productionItems?.length ?? 0), 0) ?? 0;

            return (
              <div
                key={project.id}
                className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden"
              >
                {/* ── En-tête du projet ── */}
                <div className="p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 flex-wrap">
                        <h2 className="text-lg font-semibold text-gray-900 truncate">{project.name}</h2>
                        <span className="text-sm text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full flex-shrink-0">
                          {project.clientName}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                        <span>{unitCount} unité{unitCount !== 1 ? 's' : ''}</span>
                        <span>·</span>
                        <span>{itemCount} élément{itemCount !== 1 ? 's' : ''}</span>
                      </div>
                    </div>

                    {/* Boutons rapport projet */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button
                        onClick={() => withLoading(`pdf-p-${project.id}`, () => onGenerateProjectReport(project.id))}
                        disabled={!!loadingStates[`pdf-p-${project.id}`]}
                        className="flex items-center gap-1.5 px-3 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 disabled:opacity-60 transition-colors"
                      >
                        {loadingStates[`pdf-p-${project.id}`] ? (
                          <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg>
                        ) : (
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                        )}
                        PDF Projet
                      </button>
                      <button
                        onClick={() => withLoading(`xls-p-${project.id}`, () => onGenerateProjectReportExcel(project.id))}
                        disabled={!!loadingStates[`xls-p-${project.id}`]}
                        className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 text-white text-sm font-medium rounded-lg hover:bg-emerald-700 disabled:opacity-60 transition-colors"
                      >
                        {loadingStates[`xls-p-${project.id}`] ? (
                          <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg>
                        ) : (
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                        )}
                        Excel Projet
                      </button>
                      <button
                        onClick={() => openEmailModal('project', project.id, project.name)}
                        title="Envoyer par email"
                        className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                        Email
                      </button>

                      {/* Bouton accordéon unités */}
                      {unitCount > 0 && (
                        <button
                          onClick={() => toggleExpand(project.id)}
                          className="flex items-center gap-1.5 px-3 py-2 bg-gray-100 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-200 transition-colors"
                        >
                          <svg
                            className={`w-4 h-4 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
                            fill="none" stroke="currentColor" viewBox="0 0 24 24"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                          Unités ({unitCount})
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* ── Liste des unités (accordéon) ── */}
                {isExpanded && unitCount > 0 && (
                  <div className="border-t border-gray-100 bg-gray-50 px-5 py-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {project.units!.map((unit) => {
                        const items = unit.productionItems?.length ?? 0;
                        return (
                          <div
                            key={unit.id}
                            className="bg-white border border-gray-200 rounded-lg p-3 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <p className="font-medium text-gray-900 text-sm truncate">{unit.unitIdentifier}</p>
                              <p className="text-xs text-gray-400 mt-0.5">{items} élément{items !== 1 ? 's' : ''}</p>
                            </div>
                            <div className="flex gap-1.5 flex-shrink-0">
                              <button
                                onClick={() => withLoading(`pdf-u-${unit.id}`, () => onGenerateUnitReport(unit.id))}
                                disabled={!!loadingStates[`pdf-u-${unit.id}`]}
                                title="Télécharger PDF"
                                className="p-1.5 bg-red-50 text-red-600 rounded hover:bg-red-100 disabled:opacity-60 transition-colors"
                              >
                                {loadingStates[`pdf-u-${unit.id}`] ? (
                                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg>
                                ) : (
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                                )}
                              </button>
                              <button
                                onClick={() => withLoading(`xls-u-${unit.id}`, () => onGenerateUnitReportExcel(unit.id))}
                                disabled={!!loadingStates[`xls-u-${unit.id}`]}
                                title="Télécharger Excel"
                                className="p-1.5 bg-emerald-50 text-emerald-600 rounded hover:bg-emerald-100 disabled:opacity-60 transition-colors"
                              >
                                {loadingStates[`xls-u-${unit.id}`] ? (
                                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg>
                                ) : (
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                                )}
                              </button>
                              <button
                                onClick={() => openEmailModal('unit', unit.id, unit.unitIdentifier)}
                                title="Envoyer par email"
                                className="p-1.5 bg-blue-50 text-blue-600 rounded hover:bg-blue-100 transition-colors"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                </svg>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Modale email ────────────────────────────────────────────────── */}
      {emailModal && (
        <div
          className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4"
          onClick={(e) => { if (e.target === e.currentTarget) closeEmailModal(); }}
        >
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            {/* En-tête */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900">Envoyer par email</h3>
                  <p className="text-xs text-gray-500 truncate max-w-[220px]">{emailModal.name}</p>
                </div>
              </div>
              <button onClick={closeEmailModal} className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-gray-600 transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="px-6 py-5 space-y-4">
              {/* Email destinataire */}
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-1.5">Email du destinataire</label>
                <input
                  type="email"
                  placeholder="client@example.com"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                  autoFocus
                />
              </div>

              {/* Objet */}
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-1.5">Objet</label>
                <input
                  type="text"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                  placeholder="Objet de l'email"
                />
              </div>

              {/* Message */}
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-1.5">Message</label>
                <textarea
                  value={emailMessage}
                  onChange={(e) => setEmailMessage(e.target.value)}
                  rows={5}
                  className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm resize-none"
                  placeholder="Votre message..."
                />
                <p className="text-xs text-gray-400 mt-1">Le rapport sera joint automatiquement en pièce jointe.</p>
              </div>

              {/* Choix du format — uniquement pour les unités */}
              {emailModal.type === 'unit' && (
                <div>
                  <label className="text-sm font-medium text-gray-700 block mb-2">Format de la pièce jointe</label>
                  <div className="flex gap-2">
                    {(['excel', 'pdf'] as const).map((f) => (
                      <button
                        key={f}
                        onClick={() => setEmailModal((m) => m ? { ...m, format: f } : m)}
                        className={`flex-1 py-2.5 rounded-lg text-sm font-medium border-2 transition-colors flex items-center justify-center gap-2 ${
                          emailModal.format === f
                            ? f === 'pdf'
                              ? 'bg-red-600 text-white border-red-600'
                              : 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                        }`}
                      >
                        {f === 'pdf' ? (
                          <><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg> PDF</>
                        ) : (
                          <><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg> Excel</>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {emailModal.type === 'project' && (
                <p className="text-xs bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg px-3 py-2">
                  Le rapport Excel complet du projet sera envoyé en pièce jointe.
                </p>
              )}
            </div>

            {/* Boutons */}
            <div className="flex gap-2 px-6 pb-5">
              <button
                onClick={closeEmailModal}
                className="flex-1 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={sendEmail}
                disabled={!emailInput.includes('@') || isSendingEmail}
                className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
              >
                {isSendingEmail ? (
                  <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg> Envoi en cours…</>
                ) : (
                  <><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg> Envoyer</>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Toast confirmation ────────────────────────────────────────── */}
      {emailToast && (
        <div
          className={`fixed bottom-6 right-6 z-[200] flex items-center gap-3 px-4 py-3.5 rounded-xl shadow-2xl text-sm font-medium max-w-sm ${
            emailToast.ok ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'
          }`}
        >
          {emailToast.ok ? (
            <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          ) : (
            <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          )}
          <span>{emailToast.msg}</span>
          <button onClick={() => setEmailToast(null)} className="ml-auto opacity-75 hover:opacity-100">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
