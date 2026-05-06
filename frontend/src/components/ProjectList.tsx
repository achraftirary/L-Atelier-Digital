import { Project } from '../types';

interface ProjectListProps {
  projects: Project[];
  onSelectProject: (project: Project) => void;
  onCreateProject: () => void;
  onBack: () => void;
}

const DONE_STATUSES = new Set(['TERMINE_USINE', 'LIVRE', 'EN_POSE']);

function getCompletionPercent(project: Project): number {
  const items = project.units?.flatMap(u => u.productionItems ?? []) ?? [];
  if (items.length === 0) return 0;
  const done = items.filter(i => DONE_STATUSES.has(i.status)).length;
  return Math.round((done / items.length) * 100);
}

function getDeadlineInfo(expectedEndDate?: string | null): {
  label: string;
  colorClass: string;
  urgency: 'overdue' | 'critical' | 'warning' | 'ok' | null;
} | null {
  if (!expectedEndDate) return null;
  const now = new Date();
  const end = new Date(expectedEndDate);
  const diffDays = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) {
    return { label: `En retard de ${Math.abs(diffDays)}j`, colorClass: 'text-red-600 bg-red-50 border-red-200', urgency: 'overdue' };
  }
  if (diffDays === 0) {
    return { label: 'Échéance aujourd\'hui', colorClass: 'text-red-600 bg-red-50 border-red-200', urgency: 'critical' };
  }
  if (diffDays <= 7) {
    return { label: `J-${diffDays}`, colorClass: 'text-amber-700 bg-amber-50 border-amber-200', urgency: 'warning' };
  }
  if (diffDays <= 30) {
    return { label: `J-${diffDays}`, colorClass: 'text-blue-700 bg-blue-50 border-blue-200', urgency: 'ok' };
  }
  return { label: `J-${diffDays}`, colorClass: 'text-slate-600 bg-slate-50 border-slate-200', urgency: 'ok' };
}

export default function ProjectList({
  projects,
  onSelectProject,
  onCreateProject,
}: ProjectListProps) {
  const sortedProjects = [...projects].sort((a, b) => {
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  };

  return (
    <div className="bg-slate-100 min-h-screen">
      {/* Sub-header */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Gestion des Projets</h1>
              <p className="text-gray-500 text-sm mt-0.5">
                {projects.length} projet{projects.length !== 1 ? 's' : ''} au total
              </p>
            </div>
            <button
              onClick={onCreateProject}
              className="px-5 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 font-semibold transition-colors flex items-center gap-2 shadow"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Nouveau Projet
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {projects.length === 0 ? (
          <div className="text-center py-16">
            <svg
              className="mx-auto h-16 w-16 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
              />
            </svg>
            <h3 className="mt-4 text-lg font-medium text-gray-900">Aucun projet</h3>
            <p className="mt-2 text-sm text-gray-500">
              Commencez par créer votre premier projet
            </p>
            <button
              onClick={onCreateProject}
              className="mt-6 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold transition-colors inline-flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Créer mon premier projet
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sortedProjects.map((project, index) => {
              const unitCount = project.units?.length || 0;
              const itemCount = project.units?.reduce(
                (acc, unit) => acc + (unit.productionItems?.length || 0),
                0
              ) || 0;
              const completion = getCompletionPercent(project);
              const deadline = getDeadlineInfo(project.expectedEndDate);

              const progressColor =
                completion === 100
                  ? 'from-emerald-500 to-emerald-600'
                  : completion >= 60
                  ? 'from-blue-500 to-cyan-500'
                  : completion >= 30
                  ? 'from-amber-400 to-orange-500'
                  : 'from-slate-300 to-slate-400';

              return (
                <div
                  key={project.id}
                  className="bg-white rounded-xl shadow-md hover:shadow-xl transition-all duration-200 overflow-hidden border border-gray-200 hover:border-blue-400 cursor-pointer group flex flex-col"
                  onClick={() => onSelectProject(project)}
                >
                  {/* Top accent: progress bar */}
                  <div className="h-1.5 bg-gray-100 w-full">
                    <div
                      className={`h-full bg-gradient-to-r ${progressColor} transition-all duration-500`}
                      style={{ width: `${completion}%` }}
                    />
                  </div>

                  {/* Badge row */}
                  <div className="flex items-center gap-2 px-4 pt-3">
                    {index === 0 && (
                      <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold px-2 py-0.5 rounded-full">
                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        Récent
                      </span>
                    )}
                    {deadline && (
                      <span className={`inline-flex items-center gap-1 border text-xs font-semibold px-2 py-0.5 rounded-full ${deadline.colorClass}`}>
                        {deadline.urgency === 'overdue' && (
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        )}
                        {(deadline.urgency === 'critical' || deadline.urgency === 'warning') && (
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        )}
                        {deadline.label}
                      </span>
                    )}
                    {completion === 100 && (
                      <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold px-2 py-0.5 rounded-full">
                        Terminé
                      </span>
                    )}
                  </div>

                  <div className="p-4 flex-1 flex flex-col">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg font-bold text-gray-900 group-hover:text-blue-600 transition-colors truncate">
                          {project.name}
                        </h3>
                        <p className="text-gray-500 text-sm mt-0.5 flex items-center gap-1.5 truncate">
                          <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                          </svg>
                          {project.clientName}
                        </p>
                      </div>
                      <svg
                        className="w-5 h-5 text-gray-400 group-hover:text-blue-500 transition-colors flex-shrink-0 ml-2"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>

                    {/* Completion progress */}
                    {itemCount > 0 && (
                      <div className="mb-3">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="text-gray-500 font-medium">Avancement</span>
                          <span className={`font-bold ${completion === 100 ? 'text-emerald-600' : completion >= 60 ? 'text-blue-600' : 'text-gray-700'}`}>
                            {completion}%
                          </span>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full bg-gradient-to-r ${progressColor} rounded-full transition-all duration-500`}
                            style={{ width: `${completion}%` }}
                          />
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2 mb-3">
                      <div className="bg-slate-50 rounded-lg px-3 py-2 flex items-center gap-2">
                        <svg className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                        </svg>
                        <span className="text-xs text-gray-600"><span className="font-semibold text-gray-900">{unitCount}</span> unité{unitCount !== 1 ? 's' : ''}</span>
                      </div>
                      <div className="bg-slate-50 rounded-lg px-3 py-2 flex items-center gap-2">
                        <svg className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                        </svg>
                        <span className="text-xs text-gray-600"><span className="font-semibold text-gray-900">{itemCount}</span> élément{itemCount !== 1 ? 's' : ''}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-gray-400 mb-4">
                      <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      Créé le {formatDate(project.createdAt)}
                    </div>

                    <div className="mt-auto pt-3 border-t border-gray-100">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectProject(project);
                        }}
                        className="w-full py-2 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors flex items-center justify-center gap-2 text-sm"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        Gérer ce projet
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
