import { useState, useEffect } from 'react'
import { statsService } from '../services/api.service'
import {
  IntelligenceResponse, ProjectRisk, StuckItem, MaterialAlert,
  PredictionStatsResponse, SupplierDelayPrediction, PredictionRiskLevel, RiskGrade,
} from '../types'

interface Props { onBack: () => void }

// ─── Helpers ──────────────────────────────────────────────────────────────────
function fmt(d: string) {
  return new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
}
function fmtShort(d: string) {
  return new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
}
function daysBetween(a: string, b: string) {
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86_400_000)
}

// ─── Grade config ─────────────────────────────────────────────────────────────
const GRADE_META: Record<RiskGrade, { ring: string; bg: string; text: string; label: string; glow: string }> = {
  A: { ring: 'ring-emerald-400', bg: 'bg-emerald-50', text: 'text-emerald-700', label: 'Excellent', glow: 'shadow-emerald-200' },
  B: { ring: 'ring-blue-400',    bg: 'bg-blue-50',    text: 'text-blue-700',    label: 'Bon',       glow: 'shadow-blue-200'   },
  C: { ring: 'ring-amber-400',   bg: 'bg-amber-50',   text: 'text-amber-700',   label: 'Attention', glow: 'shadow-amber-200'  },
  D: { ring: 'ring-red-400',     bg: 'bg-red-50',     text: 'text-red-700',     label: 'Critique',  glow: 'shadow-red-200'    },
}

const RISK_META: Record<PredictionRiskLevel, { badge: string; dot: string; label: string }> = {
  HIGH:   { badge: 'bg-red-100 text-red-700 border-red-200',       dot: 'bg-red-500',    label: 'Critique' },
  MEDIUM: { badge: 'bg-amber-100 text-amber-700 border-amber-200', dot: 'bg-amber-400',  label: 'Modéré'   },
  LOW:    { badge: 'bg-emerald-100 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500', label: 'Faible' },
}

const STATUS_COLORS: Record<string, string> = {
  ATTENTE_PLAN: 'bg-slate-400',
  EN_COURS_FABRICATION: 'bg-blue-500',
  TERMINE_USINE: 'bg-amber-500',
  LIVRE: 'bg-emerald-500',
  EN_POSE: 'bg-indigo-500',
}
const STATUS_LABELS: Record<string, string> = {
  ATTENTE_PLAN: 'Attente',
  EN_COURS_FABRICATION: 'Fabrication',
  TERMINE_USINE: 'Terminé usine',
  LIVRE: 'Livré',
  EN_POSE: 'En pose',
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function GradeRing({ grade, score }: { grade: RiskGrade; score: number }) {
  const m = GRADE_META[grade]
  const r = 36
  const circ = 2 * Math.PI * r
  const dash = (score / 100) * circ
  return (
    <div className="relative w-24 h-24 flex-shrink-0">
      <svg className="w-24 h-24 -rotate-90">
        <circle cx="48" cy="48" r={r} fill="none" stroke="currentColor" strokeWidth="7" className="text-slate-100" />
        <circle cx="48" cy="48" r={r} fill="none" stroke="currentColor" strokeWidth="7"
          strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
          className={grade === 'A' ? 'text-emerald-500' : grade === 'B' ? 'text-blue-500' : grade === 'C' ? 'text-amber-500' : 'text-red-500'}
          style={{ transition: 'stroke-dasharray 1s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`text-3xl font-black ${m.text}`}>{grade}</span>
        <span className="text-[10px] font-semibold text-slate-400">{score}/100</span>
      </div>
    </div>
  )
}

function ProjectRiskCard({ risk }: { risk: ProjectRisk }) {
  const m = GRADE_META[risk.grade]
  const deadlineUrgent = risk.daysUntilDeadline !== null && risk.daysUntilDeadline <= 14
  const deadlineOverdue = risk.daysUntilDeadline !== null && risk.daysUntilDeadline < 0

  return (
    <div className={`bg-white rounded-2xl border-2 shadow-lg ${m.glow} ${
      risk.grade === 'D' ? 'border-red-200' : risk.grade === 'C' ? 'border-amber-200' : 'border-slate-100'
    } p-5 flex gap-5`}>
      <GradeRing grade={risk.grade} score={risk.score} />

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="min-w-0">
            <h3 className="font-bold text-slate-900 text-base leading-tight truncate">{risk.projectName}</h3>
            <p className="text-xs text-slate-500 mt-0.5 truncate">{risk.clientName}</p>
          </div>
          <div className="flex flex-col items-end gap-1 flex-shrink-0">
            {risk.daysUntilDeadline !== null && (
              <span className={`text-xs font-bold px-2 py-0.5 rounded-lg ${
                deadlineOverdue ? 'bg-red-100 text-red-700' :
                deadlineUrgent ? 'bg-amber-100 text-amber-700' :
                'bg-slate-100 text-slate-600'
              }`}>
                {deadlineOverdue ? `+${Math.abs(risk.daysUntilDeadline)}j retard` : `J-${risk.daysUntilDeadline}`}
              </span>
            )}
            {risk.stuckCount > 0 && (
              <span className="text-[10px] font-semibold bg-orange-100 text-orange-700 px-2 py-0.5 rounded-lg">
                {risk.stuckCount} bloqué{risk.stuckCount > 1 ? 's' : ''}
              </span>
            )}
          </div>
        </div>

        {/* Completion vs time */}
        <div className="space-y-2 mb-3">
          <div>
            <div className="flex justify-between text-[10px] text-slate-500 mb-1">
              <span>Avancement réel</span>
              <span className="font-semibold text-slate-700">{risk.completionPct}%</span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500 rounded-full transition-all duration-700" style={{ width: `${risk.completionPct}%` }} />
            </div>
          </div>
          {risk.timeElapsedPct > 0 && (
            <div>
              <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                <span>Temps écoulé</span>
                <span>{risk.timeElapsedPct}%</span>
              </div>
              <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div className={`h-full rounded-full transition-all duration-700 ${risk.scheduleGap >= 0 ? 'bg-blue-400' : 'bg-red-400'}`}
                  style={{ width: `${risk.timeElapsedPct}%` }} />
              </div>
            </div>
          )}
        </div>

        {/* Forecast */}
        {risk.forecast && risk.forecast.velocityPerDay > 0 && (
          <div className={`text-xs px-3 py-2 rounded-xl flex items-center gap-2 ${
            risk.forecast.willMeetDeadline === true ? 'bg-emerald-50 text-emerald-700' :
            risk.forecast.willMeetDeadline === false ? 'bg-red-50 text-red-700' :
            'bg-slate-50 text-slate-600'
          }`}>
            <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            {risk.forecast.estimatedFinishDate
              ? `Fin estimée: ${fmtShort(risk.forecast.estimatedFinishDate)} · ${risk.forecast.velocityPerDay.toFixed(1)} items/j`
              : `${risk.forecast.remainingItems} items restants · pas de données de vélocité`
            }
          </div>
        )}
      </div>
    </div>
  )
}

function StuckRow({ item }: { item: StuckItem }) {
  const urgency = item.stuckDays >= 21 ? 'text-red-700 bg-red-50' : item.stuckDays >= 10 ? 'text-amber-700 bg-amber-50' : 'text-slate-600 bg-slate-50'
  return (
    <div className="flex items-center gap-4 py-3 px-4 hover:bg-slate-50 rounded-xl transition-colors">
      <div className={`flex-shrink-0 text-xs font-black px-2.5 py-1 rounded-lg min-w-[52px] text-center ${urgency}`}>
        {item.stuckDays}j
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-slate-800 truncate">{item.designation}</p>
        <p className="text-xs text-slate-400 truncate">{item.projectName} · {item.unitIdentifier} · <span className="font-mono">{item.dimensions}</span></p>
      </div>
      <span className={`flex-shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full text-white ${STATUS_COLORS[item.status] ?? 'bg-slate-400'}`}>
        {STATUS_LABELS[item.status] ?? item.status}
      </span>
    </div>
  )
}

function MaterialAlertRow({ alert }: { alert: MaterialAlert }) {
  const pct = Math.min((alert.currentStock / (alert.neededByPendingItems || 1)) * 100, 100)
  return (
    <div className="p-4 rounded-xl border border-red-100 bg-red-50/50">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="min-w-0">
          <p className="text-sm font-bold text-slate-800 truncate">{alert.materialName}</p>
          <p className="text-xs text-slate-500">{alert.essence} · <span className="font-mono">{alert.dimensions}</span></p>
        </div>
        <span className="flex-shrink-0 text-xs font-bold text-red-700 bg-red-100 px-2 py-0.5 rounded-lg">
          -{alert.shortfall.toFixed(1)} {alert.unit}
        </span>
      </div>
      <div className="h-2 bg-red-100 rounded-full overflow-hidden mb-2">
        <div className="h-full bg-red-400 rounded-full" style={{ width: `${pct}%` }} />
      </div>
      <div className="flex justify-between text-[10px] text-slate-500">
        <span>Stock: <strong>{alert.currentStock} {alert.unit}</strong></span>
        <span>Nécessaire: <strong>{alert.neededByPendingItems} {alert.unit}</strong></span>
        <span>{alert.affectedItemsCount} item{alert.affectedItemsCount > 1 ? 's' : ''} en attente</span>
      </div>
    </div>
  )
}


function SupplierAlertCard({ alert }: { alert: SupplierDelayPrediction }) {
  const r = RISK_META[alert.riskLevel]
  const receivedPct = alert.requiredQty > 0 ? Math.min((alert.receivedQty / alert.requiredQty) * 100, 100) : 0
  const daysToDeadline = daysBetween(new Date().toISOString(), alert.plannedPoseDate)
  const isLate = daysBetween(alert.plannedPoseDate, alert.estimatedReceptionDate) > 0

  return (
    <div className={`rounded-2xl border p-4 bg-white ${isLate ? 'border-red-200' : alert.riskLevel === 'MEDIUM' ? 'border-amber-200' : 'border-slate-200'}`}>
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${r.badge}`}>
            <span className={`inline-block w-1.5 h-1.5 rounded-full ${r.dot} mr-1`} />
            {r.label}
          </span>
          <div>
            <p className="text-sm font-bold text-slate-900 leading-tight">{alert.projectName}</p>
            <p className="text-[10px] text-slate-400">{alert.unitIdentifier}</p>
          </div>
        </div>
        <span className={`text-xs font-bold px-2 py-0.5 rounded-lg flex-shrink-0 ${daysToDeadline < 7 ? 'bg-red-100 text-red-700' : daysToDeadline < 21 ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'}`}>
          J{daysToDeadline >= 0 ? '-' : '+'}{Math.abs(daysToDeadline)}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 mb-3">
        <div className="bg-slate-50 rounded-lg p-2">
          <p className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider">Article</p>
          <p className="text-xs font-semibold text-slate-800 mt-0.5 truncate">{alert.inventoryItemName}</p>
        </div>
        <div className="bg-slate-50 rounded-lg p-2">
          <p className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider">Fournisseur</p>
          <p className="text-xs font-semibold text-slate-800 mt-0.5 truncate">{alert.supplier}</p>
        </div>
      </div>

      <div className="mb-3">
        <div className="flex justify-between text-[10px] mb-1">
          <span className="text-slate-500">Réception</span>
          <span className="font-semibold text-slate-700">{alert.receivedQty}/{alert.requiredQty} unités</span>
        </div>
        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
          <div className={`h-full rounded-full ${receivedPct === 100 ? 'bg-emerald-500' : receivedPct > 50 ? 'bg-amber-400' : 'bg-red-400'}`}
            style={{ width: `${receivedPct}%` }} />
        </div>
      </div>

      <div className="flex gap-2 text-[10px]">
        <div className="flex-1 bg-slate-50 rounded-lg p-2 text-center">
          <p className="text-slate-400">Pose prévue</p>
          <p className="font-bold text-slate-700 mt-0.5">{fmt(alert.plannedPoseDate)}</p>
        </div>
        <div className={`flex-1 rounded-lg p-2 text-center ${isLate ? 'bg-red-50' : 'bg-emerald-50'}`}>
          <p className="text-slate-400">Réception estimée</p>
          <p className={`font-bold mt-0.5 ${isLate ? 'text-red-700' : 'text-emerald-700'}`}>{fmt(alert.estimatedReceptionDate)}</p>
        </div>
      </div>
    </div>
  )
}

// ─── Tabs ─────────────────────────────────────────────────────────────────────
type Tab = 'overview' | 'flux' | 'stock' | 'suppliers'

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  {
    id: 'overview', label: 'Vue d\'ensemble',
    icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 5a1 1 0 011-1h4a1 1 0 011 1v5a1 1 0 01-1 1H5a1 1 0 01-1-1V5zm10 0a1 1 0 011-1h4a1 1 0 011 1v2a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zm10-3a1 1 0 011-1h4a1 1 0 011 1v7a1 1 0 01-1 1h-4a1 1 0 01-1-1v-7z" /></svg>,
  },
  {
    id: 'flux', label: 'Flux & Blocages',
    icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>,
  },
  {
    id: 'stock', label: 'Matériaux',
    icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>,
  },
  {
    id: 'suppliers', label: 'Fournisseurs',
    icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /></svg>,
  },
]

// ─── Main component ───────────────────────────────────────────────────────────
export default function PredictionsPage({ onBack: _onBack }: Props) {
  const [intel, setIntel] = useState<IntelligenceResponse | null>(null)
  const [supply, setSupply] = useState<PredictionStatsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState<Tab>('overview')
  const [supplierFilter, setSupplierFilter] = useState<PredictionRiskLevel | 'ALL'>('ALL')

  useEffect(() => {
    Promise.all([
      statsService.getIntelligence().then(r => setIntel(r.data)),
      statsService.getPredictions().then(r => setSupply(r.data)),
    ])
      .catch(() => setError('Impossible de charger les données d\'analyse'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div className="min-h-[70vh] flex items-center justify-center">
      <div className="text-center">
        <div className="relative mx-auto mb-6 w-16 h-16">
          <div className="absolute inset-0 rounded-full border-4 border-indigo-100" />
          <div className="absolute inset-0 rounded-full border-4 border-t-indigo-600 animate-spin" />
          <div className="absolute inset-0 flex items-center justify-center">
            <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
        </div>
        <p className="text-slate-700 font-semibold">Analyse en cours…</p>
        <p className="text-slate-400 text-sm mt-1">Calcul des scores de risque et des prédictions</p>
      </div>
    </div>
  )

  if (error) return (
    <div className="max-w-xl mx-auto mt-16 px-4 text-center">
      <div className="bg-red-50 border border-red-200 rounded-2xl p-8">
        <p className="text-red-700 font-semibold">{error}</p>
      </div>
    </div>
  )

  if (!intel) return null

  const globalGradeMeta = GRADE_META[intel.globalGrade]
  const criticalProjects = intel.projectRisks.filter(p => p.grade === 'D').length
  const supplierAlerts = supply ? supply.alerts.filter(a => a.riskLevel === 'HIGH').length : 0
  const filteredSupplierAlerts = supply
    ? (supplierFilter === 'ALL' ? supply.alerts : supply.alerts.filter(a => a.riskLevel === supplierFilter))
    : []

  return (
    <div className="min-h-screen bg-slate-50">

      {/* Hero header */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 px-4 sm:px-8 pt-8 pb-0">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-start justify-between gap-4 mb-8">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center">
                  <svg className="w-5 h-5 text-indigo-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <span className="text-indigo-300 text-xs font-semibold uppercase tracking-widest">Intelligence IA</span>
              </div>
              <h1 className="text-3xl font-black text-white tracking-tight">Centre de Prédictions</h1>
              <p className="text-slate-400 mt-1 text-sm">Analyse temps réel · {new Date(intel.generatedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</p>
            </div>

            {/* Global score */}
            <div className="flex items-center gap-4 bg-white/5 border border-white/10 rounded-2xl px-5 py-4">
              <div className="text-right">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Score global</p>
                <p className={`text-4xl font-black mt-1 ${
                  intel.globalGrade === 'A' ? 'text-emerald-400' :
                  intel.globalGrade === 'B' ? 'text-blue-400' :
                  intel.globalGrade === 'C' ? 'text-amber-400' : 'text-red-400'
                }`}>{intel.globalGrade}</p>
                <p className="text-slate-400 text-xs">{intel.globalScore}/100 · {globalGradeMeta.label}</p>
              </div>
            </div>
          </div>

          {/* KPI strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            {[
              { label: 'Projets analysés', value: intel.projectRisks.length, sub: `${criticalProjects} critique${criticalProjects !== 1 ? 's' : ''}`, color: 'text-white' },
              { label: 'Éléments bloqués', value: intel.stuckItems.length, sub: 'depuis trop longtemps', color: intel.stuckItems.length > 0 ? 'text-orange-400' : 'text-emerald-400' },
              { label: 'Alertes matériaux', value: intel.materialAlerts.length, sub: 'stocks insuffisants', color: intel.materialAlerts.length > 0 ? 'text-amber-400' : 'text-emerald-400' },
              { label: 'Alertes fournisseurs', value: supplierAlerts, sub: 'retards confirmés', color: supplierAlerts > 0 ? 'text-red-400' : 'text-emerald-400' },
            ].map(kpi => (
              <div key={kpi.label} className="bg-white/6 border border-white/8 rounded-xl px-4 py-3">
                <p className={`text-2xl font-black ${kpi.color}`}>{kpi.value}</p>
                <p className="text-white text-xs font-semibold leading-tight mt-0.5">{kpi.label}</p>
                <p className="text-slate-500 text-[10px] mt-0.5">{kpi.sub}</p>
              </div>
            ))}
          </div>

          {/* Tabs */}
          <div className="flex gap-1">
            {TABS.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-t-xl border-b-2 transition-all ${
                  activeTab === tab.id
                    ? 'bg-slate-50 text-slate-900 border-indigo-500'
                    : 'text-slate-400 border-transparent hover:text-slate-200 hover:bg-white/5'
                }`}
              >
                {tab.icon}
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tab content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8">

        {/* ── TAB: Vue d'ensemble ── */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900 mb-1">Score de risque par projet</h2>
              <p className="text-sm text-slate-500 mb-4">Composite: avancement vs temps écoulé, items bloqués, prévisions de livraison</p>
              {intel.projectRisks.length === 0 ? (
                <EmptyState text="Aucun projet avec des éléments de production" />
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {[...intel.projectRisks].sort((a, b) => a.score - b.score).map(risk => (
                    <ProjectRiskCard key={risk.projectId} risk={risk} />
                  ))}
                </div>
              )}
            </div>

            {/* Workload heatmap */}
            {intel.workload.length > 0 && (
              <div>
                <h2 className="text-lg font-bold text-slate-900 mb-1">Répartition de la charge</h2>
                <p className="text-sm text-slate-500 mb-4">Distribution des éléments par phase de production, par projet</p>
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 border-b border-slate-200">
                        <tr>
                          <th className="text-left px-5 py-3 font-semibold text-slate-600">Projet</th>
                          {Object.keys(STATUS_LABELS).map(s => (
                            <th key={s} className="text-center px-3 py-3 font-semibold text-slate-600 whitespace-nowrap">
                              <div className="flex items-center justify-center gap-1">
                                <span className={`w-2 h-2 rounded-full ${STATUS_COLORS[s]}`} />
                                <span className="hidden md:inline text-xs">{STATUS_LABELS[s]}</span>
                              </div>
                            </th>
                          ))}
                          <th className="text-center px-3 py-3 font-semibold text-slate-600">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {intel.workload.map(row => (
                          <tr key={row.projectId} className="hover:bg-slate-50">
                            <td className="px-5 py-3 font-semibold text-slate-900 max-w-[160px] truncate">{row.projectName}</td>
                            {(['ATTENTE_PLAN','EN_COURS_FABRICATION','TERMINE_USINE','LIVRE','EN_POSE'] as const).map(s => (
                              <td key={s} className="text-center px-3 py-3">
                                {row[s] > 0 ? (
                                  <span className={`inline-flex items-center justify-center w-7 h-7 rounded-lg text-white text-xs font-bold ${STATUS_COLORS[s]}`}>
                                    {row[s]}
                                  </span>
                                ) : (
                                  <span className="text-slate-300 text-xs">—</span>
                                )}
                              </td>
                            ))}
                            <td className="text-center px-3 py-3 font-bold text-slate-700">{row.total}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── TAB: Flux & Blocages ── */}
        {activeTab === 'flux' && (
          <div className="space-y-6">
            {/* Stuck items */}
            <div>
              <div className="flex items-center gap-3 mb-4">
                <h2 className="text-lg font-bold text-slate-900">Éléments bloqués</h2>
                {intel.stuckItems.length > 0 && (
                  <span className="bg-orange-100 text-orange-700 text-xs font-bold px-2.5 py-0.5 rounded-full">
                    {intel.stuckItems.length}
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-500 mb-4">
                Items sans mouvement au-delà des seuils: Attente plan &gt;5j · Fabrication &gt;14j · Terminé usine &gt;7j
              </p>
              {intel.stuckItems.length === 0 ? (
                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-8 text-center">
                  <div className="w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
                    <svg className="w-6 h-6 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <p className="text-emerald-900 font-bold">Aucun blocage détecté</p>
                  <p className="text-emerald-600 text-sm mt-1">Tous les éléments progressent dans les temps</p>
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm divide-y divide-slate-100">
                  {intel.stuckItems.map(item => <StuckRow key={item.itemId} item={item} />)}
                </div>
              )}
            </div>

            {/* Velocity forecasts */}
            <div>
              <h2 className="text-lg font-bold text-slate-900 mb-1">Prévisions de complétion</h2>
              <p className="text-sm text-slate-500 mb-4">Basées sur la vélocité des 14 derniers jours (items terminés/jour)</p>
              {intel.forecasts.length === 0 ? (
                <EmptyState text="Pas encore assez de données de vélocité — revenez après quelques transitions de statut" />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {intel.forecasts.map(f => {
                    const risk = intel.projectRisks.find(r => r.projectId === f.projectId)
                    return (
                      <div key={f.projectId} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                        <div className="flex items-center justify-between mb-4">
                          <div>
                            <h3 className="font-bold text-slate-900">{f.projectName}</h3>
                            <p className="text-xs text-slate-500 mt-0.5">
                              Confiance: <span className={`font-semibold ${f.confidence === 'HIGH' ? 'text-emerald-600' : f.confidence === 'MEDIUM' ? 'text-amber-600' : 'text-slate-500'}`}>{f.confidence === 'HIGH' ? 'Élevée' : f.confidence === 'MEDIUM' ? 'Modérée' : 'Faible'}</span>
                              {f.velocityPerDay > 0 && ` · ${f.velocityPerDay.toFixed(1)} items/j`}
                            </p>
                          </div>
                          {f.willMeetDeadline !== null && (
                            <span className={`text-xs font-bold px-3 py-1 rounded-xl ${f.willMeetDeadline ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                              {f.willMeetDeadline ? 'Dans les délais' : 'Retard probable'}
                            </span>
                          )}
                        </div>

                        {f.velocityPerDay > 0 ? (
                          <>
                            <div className="flex items-end justify-between gap-4 mb-3">
                              <div>
                                <p className="text-[10px] text-slate-400 uppercase tracking-wider">Fin estimée</p>
                                <p className="text-xl font-black text-slate-900 mt-0.5">
                                  {f.estimatedFinishDate ? fmtShort(f.estimatedFinishDate) : '—'}
                                </p>
                              </div>
                              <div className="text-right">
                                <p className="text-[10px] text-slate-400 uppercase tracking-wider">Restant</p>
                                <p className="text-xl font-black text-slate-700 mt-0.5">{f.remainingItems} items</p>
                              </div>
                              {risk?.expectedEndDate && (
                                <div className="text-right">
                                  <p className="text-[10px] text-slate-400 uppercase tracking-wider">Deadline</p>
                                  <p className="text-xl font-black text-slate-700 mt-0.5">{fmtShort(risk.expectedEndDate)}</p>
                                </div>
                              )}
                            </div>

                            {/* Timeline bar */}
                            {risk?.expectedEndDate && f.estimatedFinishDate && (
                              <div className="relative h-6 bg-slate-100 rounded-full overflow-hidden">
                                {/* Deadline marker */}
                                <div className="absolute top-0 bottom-0 w-0.5 bg-slate-400" style={{ left: '100%', transform: 'translateX(-1px)' }} />
                                {/* Progress */}
                                <div className={`absolute top-0 bottom-0 left-0 rounded-full flex items-center justify-end pr-2 ${f.willMeetDeadline ? 'bg-emerald-400' : 'bg-red-400'}`}
                                  style={{ width: `${Math.min(((risk.completionPct) / 100) * 100, 100)}%` }}>
                                </div>
                                <div className="absolute inset-0 flex items-center justify-center">
                                  <span className="text-[10px] font-semibold text-slate-700">{risk.completionPct}% terminé</span>
                                </div>
                              </div>
                            )}
                          </>
                        ) : (
                          <div className="bg-slate-50 rounded-xl p-4 text-center">
                            <p className="text-sm text-slate-500">{f.remainingItems} items restants</p>
                            <p className="text-xs text-slate-400 mt-1">Aucun mouvement récent — impossible de prédire</p>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── TAB: Matériaux ── */}
        {activeTab === 'stock' && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 mb-4">
              <h2 className="text-lg font-bold text-slate-900">Alertes de stock matériaux</h2>
              {intel.materialAlerts.length > 0 && (
                <span className="bg-red-100 text-red-700 text-xs font-bold px-2.5 py-0.5 rounded-full">
                  {intel.materialAlerts.length}
                </span>
              )}
            </div>
            <p className="text-sm text-slate-500 mb-4">
              Stock insuffisant pour couvrir les éléments en ATTENTE_PLAN avec une feuille de débit associée
            </p>
            {intel.materialAlerts.length === 0 ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-10 text-center">
                <div className="w-14 h-14 bg-emerald-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <svg className="w-7 h-7 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <p className="text-emerald-900 font-bold text-base">Stock suffisant</p>
                <p className="text-emerald-600 text-sm mt-1">Tous les matériaux couvrent les besoins en attente</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {intel.materialAlerts.map(alert => <MaterialAlertRow key={alert.materialId} alert={alert} />)}
              </div>
            )}
          </div>
        )}

        {/* ── TAB: Fournisseurs ── */}
        {activeTab === 'suppliers' && supply && (
          <div className="space-y-6">
            {/* Performance bar chart */}
            {supply.suppliers.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                <h2 className="font-bold text-slate-900 mb-1">Performance fournisseurs</h2>
                <p className="text-xs text-slate-400 mb-4">Délai moyen de livraison historique (jours depuis commande)</p>
                <div className="space-y-1">
                  {(() => {
                    const maxDelay = Math.max(...supply.suppliers.map(s => s.averageDelayDays), 1)
                    return supply.suppliers.sort((a,b) => b.averageDelayDays - a.averageDelayDays).map(s => {
                      const pct = (s.averageDelayDays / maxDelay) * 100
                      const color = s.averageDelayDays > 20 ? 'bg-red-400' : s.averageDelayDays > 10 ? 'bg-amber-400' : 'bg-emerald-400'
                      return (
                        <div key={s.supplier} className="flex items-center gap-3 py-2 px-3 rounded-xl hover:bg-slate-50">
                          <span className="text-sm font-medium text-slate-700 w-36 truncate">{s.supplier}</span>
                          <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                            <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
                          </div>
                          <span className="text-sm font-bold text-slate-900 w-14 text-right">{s.averageDelayDays.toFixed(1)}j</span>
                          <span className="text-xs text-slate-400 w-16 text-right">{s.historicalSamples} commande{s.historicalSamples > 1 ? 's' : ''}</span>
                        </div>
                      )
                    })
                  })()}
                </div>
              </div>
            )}

            {/* Alerts */}
            <div>
              <div className="flex items-center justify-between mb-4 gap-4">
                <div>
                  <h2 className="font-bold text-slate-900">Alertes de livraison</h2>
                  <p className="text-xs text-slate-400 mt-0.5">{supply.totalAlerts} article{supply.totalAlerts !== 1 ? 's' : ''} en suivi</p>
                </div>
                <div className="flex gap-1.5">
                  {(['ALL','HIGH','MEDIUM','LOW'] as const).map(f => (
                    <button key={f} onClick={() => setSupplierFilter(f)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                        supplierFilter === f
                          ? f === 'ALL' ? 'bg-slate-900 text-white border-slate-900'
                            : f === 'HIGH' ? 'bg-red-600 text-white border-red-600'
                            : f === 'MEDIUM' ? 'bg-amber-500 text-white border-amber-500'
                            : 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}>
                      {f === 'ALL' ? 'Tous' : RISK_META[f].label}
                      {f !== 'ALL' && <span className="ml-1 opacity-70">{supply.alerts.filter(a => a.riskLevel === f).length}</span>}
                    </button>
                  ))}
                </div>
              </div>

              {filteredSupplierAlerts.length === 0 ? (
                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-10 text-center">
                  <p className="text-emerald-900 font-bold">Aucune alerte {supplierFilter !== 'ALL' ? RISK_META[supplierFilter].label.toLowerCase() : ''}</p>
                  <p className="text-emerald-600 text-sm mt-1">Tous les approvisionnements sont dans les délais</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                  {filteredSupplierAlerts.map(alert => (
                    <SupplierAlertCard key={`${alert.unitId}-${alert.inventoryItemId}`} alert={alert} />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
      <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
        <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      </div>
      <p className="text-slate-500 text-sm">{text}</p>
    </div>
  )
}
