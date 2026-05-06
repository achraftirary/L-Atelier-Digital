import { useState, useEffect, useMemo } from 'react'
import { DropResult } from '@hello-pangea/dnd'
import axios from 'axios'

import { useAuth } from './context/AuthContext'
import LoginPage from './pages/LoginPage'

import KanbanBoard from './components/KanbanBoard'
import Header from './components/Header'
import ProjectModal from './components/ProjectModal'
import ProductionItemModal from './components/ProductionItemModal'
import ReportsPage from './components/ReportsPage'
import ProjectManagement from './components/ProjectManagement'
import ProjectList from './components/ProjectList'
import Dashboard from './components/Dashboard'
import StockPage from './components/StockPage'
import PredictionsPage from './components/PredictionsPage'
import UserManagement from './components/UserManagement'
import SettingsModal from './components/SettingsModal'

import { Project, ProductionItem, Unit, ProductionStatus } from './types'
import { projectService, productionItemService, unitService } from './services/api.service'
import { countPendingActions } from './services/offlineQueue.service'
import { initOfflineSync } from './services/offlineSync.service'

type ViewType = 'kanban' | 'projectList' | 'projectManagement' | 'dashboard' | 'reports' | 'stock' | 'predictions' | 'users'

function AppInner() {
  const { user, token, isAdmin, canManageProjects, isTechnicien } = useAuth()

  const [projects, setProjects] = useState<Project[]>([])
  const [units, setUnits] = useState<Unit[]>([])
  const [allItems, setAllItems] = useState<ProductionItem[]>([])
  const [loading, setLoading] = useState(true)
  const [pendingSyncCount, setPendingSyncCount] = useState(0)
  const [syncMessage, setSyncMessage] = useState('')

  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false)
  const [isItemModalOpen, setIsItemModalOpen] = useState(false)
  const [editingProject, setEditingProject] = useState<Project | null>(null)
  const [editingItem, setEditingItem] = useState<ProductionItem | null>(null)
  const [managingProject, setManagingProject] = useState<Project | null>(null)

  const [currentView, setCurrentView] = useState<ViewType>('kanban')
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(new Set())
  const [isSelectionMode, setIsSelectionMode] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)

  // Reload data whenever auth token changes (login/logout)
  useEffect(() => {
    if (token) loadData()
  }, [token])

  useEffect(() => {
    const refreshPendingCount = async () => {
      const count = await countPendingActions()
      setPendingSyncCount(count)
    }
    void refreshPendingCount()

    const queueListener = (event: Event) => {
      const customEvent = event as CustomEvent<{ count: number }>
      if (typeof customEvent.detail?.count === 'number') setPendingSyncCount(customEvent.detail.count)
    }
    window.addEventListener('offline-queue-changed', queueListener as EventListener)

    const disposeSync = initOfflineSync(async (result) => {
      setPendingSyncCount(result.pending)
      if (result.synced > 0) {
        setSyncMessage(`${result.synced} élément(s) synchronisé(s).`)
        await loadData()
        window.setTimeout(() => setSyncMessage(''), 3500)
      }
      if (result.failed > 0) setSyncMessage(`${result.failed} élément(s) en attente (échec sync).`)
    })

    return () => {
      window.removeEventListener('offline-queue-changed', queueListener as EventListener)
      disposeSync()
    }
  }, [])

  // Redirect technicien away from restricted views
  useEffect(() => {
    if (isTechnicien && ['reports', 'stock', 'predictions', 'users', 'projectManagement', 'projectList'].includes(currentView)) {
      setCurrentView('kanban')
    }
    if (!isAdmin && currentView === 'users') {
      setCurrentView('kanban')
    }
  }, [currentView, isTechnicien, isAdmin])

  const loadData = async () => {
    try {
      setLoading(true)
      const [projectsRes, itemsRes] = await Promise.all([
        projectService.getAll(),
        productionItemService.getAll(),
      ])
      setProjects(projectsRes.data)
      setAllItems(itemsRes.data)
      const allUnits: Unit[] = []
      projectsRes.data.forEach((p: Project) => { if (p.units) allUnits.push(...p.units) })
      setUnits(allUnits)
    } catch (error) {
      console.error('Erreur chargement données:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredItems = useMemo(() => {
    let items = [...allItems]
    if (selectedProjectId) {
      const unitIds = units.filter(u => u.projectId === selectedProjectId).map(u => u.id)
      items = items.filter(item => unitIds.includes(item.unitId))
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase()
      items = items.filter(item =>
        item.designation.toLowerCase().includes(q) ||
        item.dimensions.toLowerCase().includes(q) ||
        item.finishing.toLowerCase().includes(q)
      )
    }
    return items
  }, [allItems, selectedProjectId, searchQuery, units])

  const handleCreateProject = async (data: { name: string; clientName: string; expectedEndDate?: string }) => {
    try {
      await projectService.create(data)
      await loadData()
      setIsProjectModalOpen(false)
    } catch { alert('Erreur lors de la création du projet') }
  }

  const handleUpdateProject = async (data: { name: string; clientName: string; expectedEndDate?: string }) => {
    if (!editingProject) return
    try {
      await projectService.update(editingProject.id, data)
      await loadData()
      setIsProjectModalOpen(false)
      if (managingProject?.id === editingProject.id) {
        const updated = await projectService.getAll()
        const p = updated.data.find((x: Project) => x.id === editingProject.id)
        if (p) setManagingProject(p)
      }
      setEditingProject(null)
    } catch { alert('Erreur lors de la modification du projet') }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleSaveItem = async (data: any) => {
    try {
      if (editingItem) await productionItemService.update(editingItem.id, data)
      else await productionItemService.create(data)
      await loadData()
      setIsItemModalOpen(false)
      setEditingItem(null)
    } catch { alert('Erreur lors de la sauvegarde') }
  }

  const handleDeleteItem = async () => {
    if (!editingItem) return
    if (!confirm('Supprimer cet élément ?')) return
    try {
      await productionItemService.delete(editingItem.id)
      await loadData()
      setIsItemModalOpen(false)
      setEditingItem(null)
    } catch { alert('Erreur lors de la suppression') }
  }

  const handleDragEnd = async (result: DropResult) => {
    const { destination, source, draggableId } = result
    if (!destination || (destination.droppableId === source.droppableId && destination.index === source.index)) return

    const newStatus = destination.droppableId as ProductionStatus
    const statusToProgress: Record<ProductionStatus, number> = {
      [ProductionStatus.ATTENTE_PLAN]: 0,
      [ProductionStatus.EN_COURS_FABRICATION]: 50,
      [ProductionStatus.TERMINE_USINE]: 75,
      [ProductionStatus.LIVRE]: 100,
      [ProductionStatus.EN_POSE]: 100,
    }

    setAllItems(prev => prev.map(item =>
      item.id === draggableId ? { ...item, status: newStatus, progressPercentage: statusToProgress[newStatus] } : item
    ))

    try {
      await productionItemService.updateStatus(draggableId, newStatus)
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 409) {
        const payload = err.response.data as { error?: string; shortages?: Array<{ materialName: string; requiredQty: number; stockActuel: number; missingQty: number; unit: string }>; canProceedWithWarning?: boolean }
        const shortagesText = payload.shortages?.length
          ? `\n\nManquants:\n${payload.shortages.map(s => `- ${s.materialName}: requis ${s.requiredQty} ${s.unit}, stock ${s.stockActuel} ${s.unit}, manque ${s.missingQty} ${s.unit}`).join('\n')}`
          : ''
        if (!payload.canProceedWithWarning) { alert(payload.error || 'Transition bloquée.'); await loadData(); return }
        if (window.confirm(`${payload.error || 'Vérification stock échouée.'}${shortagesText}\n\nContinuer quand même ?`)) {
          try { await productionItemService.updateStatus(draggableId, newStatus, true); return } catch { /**/ }
        }
      }
      console.error('Erreur mise à jour statut:', err)
      await loadData()
    }
  }

  const handleToggleSelect = (id: string) => {
    setSelectedItemIds(prev => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next })
  }
  const handleClearSelection = () => { setSelectedItemIds(new Set()); setIsSelectionMode(false) }

  const handleBulkMove = async (targetStatus: ProductionStatus) => {
    if (selectedItemIds.size === 0) return
    const statusToProgress: Record<ProductionStatus, number> = {
      [ProductionStatus.ATTENTE_PLAN]: 0, [ProductionStatus.EN_COURS_FABRICATION]: 50,
      [ProductionStatus.TERMINE_USINE]: 75, [ProductionStatus.LIVRE]: 100, [ProductionStatus.EN_POSE]: 100,
    }
    setAllItems(prev => prev.map(item => selectedItemIds.has(item.id) ? { ...item, status: targetStatus, progressPercentage: statusToProgress[targetStatus] } : item))
    try {
      for (const id of Array.from(selectedItemIds)) {
        try {
          await productionItemService.updateStatus(id, targetStatus)
        } catch (err) {
          if (axios.isAxiosError(err) && err.response?.status === 409) {
            const payload = err.response.data as { error?: string; canProceedWithWarning?: boolean }
            if (!payload.canProceedWithWarning) { alert(payload.error || 'Transition bloquée.'); throw err }
            if (window.confirm(`${payload.error}\n\nForcer ?`)) { await productionItemService.updateStatus(id, targetStatus, true); continue }
          }
          throw err
        }
      }
    } catch { await loadData() }
    setSelectedItemIds(new Set()); setIsSelectionMode(false)
  }

  const handleDeleteProject = async () => {
    if (!managingProject) return
    try {
      await projectService.delete(managingProject.id)
      await loadData()
      setManagingProject(null)
      setCurrentView('kanban')
    } catch { alert('Erreur lors de la suppression du projet') }
  }

  const handleViewChange = (view: ViewType) => {
    if (view !== 'projectManagement') setManagingProject(null)
    setCurrentView(view)
  }

  if (!user) return <LoginPage />

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-blue-200 text-sm">Chargement...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-100">
      {syncMessage && (
        <div className="fixed top-0 left-0 right-0 z-50 bg-blue-600 text-white text-sm text-center py-2 shadow-lg">
          {syncMessage}
        </div>
      )}

      <Header
        projects={projects}
        selectedProjectId={selectedProjectId}
        searchQuery={searchQuery}
        currentView={currentView}
        onProjectChange={setSelectedProjectId}
        onSearchChange={setSearchQuery}
        onViewChange={handleViewChange}
        onNewProject={() => { setEditingProject(null); setIsProjectModalOpen(true) }}
        onOpenSettings={() => setIsSettingsOpen(true)}
        pendingSyncCount={pendingSyncCount}
      />

      <main>
        {/* Kanban */}
        {currentView === 'kanban' && (
          <div className="py-6 px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center bg-white rounded-2xl p-5 shadow-sm border border-slate-200 mb-6">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Suivi de Production</h2>
                <p className="text-slate-500 text-sm mt-0.5">
                  {filteredItems.length} élément{filteredItems.length !== 1 ? 's' : ''}
                  {selectedProjectId && <span className="ml-2 text-blue-600 font-medium bg-blue-50 px-2 py-0.5 rounded-full text-xs">Filtré</span>}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => isSelectionMode ? handleClearSelection() : setIsSelectionMode(true)}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors border ${isSelectionMode ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  {isSelectionMode ? `Sélection (${selectedItemIds.size})` : 'Sélectionner'}
                </button>
                {canManageProjects && (
                  <button
                    onClick={() => { setEditingItem(null); setIsItemModalOpen(true) }}
                    className="bg-gradient-to-r from-emerald-500 to-teal-600 text-white px-5 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 shadow-md hover:from-emerald-600 hover:to-teal-700 transition-all"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                    Nouvel élément
                  </button>
                )}
              </div>
            </div>

            <KanbanBoard
              filteredItems={filteredItems}
              onDragEnd={handleDragEnd}
              onEditItem={(item) => { setEditingItem(item); setIsItemModalOpen(true) }}
              selectedItemIds={selectedItemIds}
              onToggleSelect={handleToggleSelect}
              isSelectionMode={isSelectionMode}
            />
          </div>
        )}

        {/* Bulk action bar */}
        {currentView === 'kanban' && isSelectionMode && selectedItemIds.size > 0 && (
          <div className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-slate-200 shadow-2xl px-6 py-4">
            <div className="max-w-5xl mx-auto flex items-center justify-between gap-4 flex-wrap">
              <span className="font-semibold text-slate-900 text-sm">{selectedItemIds.size} sélectionné{selectedItemIds.size > 1 ? 's' : ''}</span>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs text-slate-500 font-medium">Déplacer vers :</span>
                {([
                  [ProductionStatus.ATTENTE_PLAN, 'Attente Plan', 'bg-slate-500'],
                  [ProductionStatus.EN_COURS_FABRICATION, 'Fabrication', 'bg-blue-600'],
                  [ProductionStatus.TERMINE_USINE, 'Prêt Pose', 'bg-amber-500'],
                  [ProductionStatus.LIVRE, 'Livré', 'bg-emerald-600'],
                  [ProductionStatus.EN_POSE, 'En Pose', 'bg-indigo-600'],
                ] as [ProductionStatus, string, string][]).map(([status, label, color]) => (
                  <button key={status} onClick={() => handleBulkMove(status)} className={`${color} text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition-opacity hover:opacity-90`}>{label}</button>
                ))}
                <button onClick={handleClearSelection} className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 text-xs font-medium hover:bg-slate-50">Annuler</button>
              </div>
            </div>
          </div>
        )}

        {currentView === 'projectList' && (
          <ProjectList
            projects={projects}
            onSelectProject={(project) => { setManagingProject(project); setCurrentView('projectManagement') }}
            onCreateProject={() => { setEditingProject(null); setIsProjectModalOpen(true) }}
            onBack={() => setCurrentView('kanban')}
          />
        )}

        {currentView === 'projectManagement' && managingProject && (
          <ProjectManagement
            project={managingProject}
            onClose={() => { setManagingProject(null); setCurrentView('kanban') }}
            onUpdate={loadData}
            onEdit={(project) => { setEditingProject(project); setIsProjectModalOpen(true) }}
            onDelete={handleDeleteProject}
          />
        )}

        {currentView === 'dashboard' && (
          <Dashboard projects={projects} units={units} items={allItems} onBack={() => setCurrentView('kanban')} />
        )}

        {currentView === 'stock' && !isTechnicien && (
          <StockPage projects={projects} units={units} items={allItems} onBack={() => setCurrentView('kanban')} />
        )}

        {currentView === 'predictions' && !isTechnicien && (
          <PredictionsPage onBack={() => setCurrentView('kanban')} />
        )}

        {currentView === 'reports' && !isTechnicien && (
          <ReportsPage
            projects={projects}
            onGenerateProjectReport={(id) => projectService.downloadReport(id)}
            onGenerateUnitReport={(id) => unitService.downloadReport(id)}
            onGenerateProjectReportExcel={(id) => projectService.downloadReportExcel(id)}
            onGenerateUnitReportExcel={(id) => unitService.downloadReportExcel(id)}
          />
        )}

        {currentView === 'users' && isAdmin && <UserManagement />}
      </main>

      <ProjectModal
        isOpen={isProjectModalOpen}
        onClose={() => { setIsProjectModalOpen(false); setEditingProject(null) }}
        onSave={editingProject ? handleUpdateProject : handleCreateProject}
        project={editingProject}
      />

      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />

      <ProductionItemModal
        isOpen={isItemModalOpen}
        onClose={() => { setIsItemModalOpen(false); setEditingItem(null) }}
        onSave={handleSaveItem}
        onDelete={editingItem ? handleDeleteItem : undefined}
        item={editingItem}
        units={units}
        projects={projects}
        onUnitCreated={loadData}
        onOfflineQueued={async () => { const count = await countPendingActions(); setPendingSyncCount(count) }}
      />
    </div>
  )
}

export default function App() {
  return <AppInner />
}
