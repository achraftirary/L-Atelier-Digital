import { useState, useEffect } from 'react'
import { Material, DebitSheet, Project, Unit, ProductionItem, InventoryItem, ProjectRequirement } from '../types'
import { materialService, debitSheetService, inventoryItemService, projectRequirementService } from '../services/api.service'

interface Props {
  projects: Project[]
  units: Unit[]
  items: ProductionItem[]
  onBack: () => void
}

type Tab = 'materials' | 'debitSheets' | 'transit'

interface MaterialForm {
  name: string
  essence: string
  dimensions: string
  stockActuel: number
  unit: string
}

const emptyMaterialForm: MaterialForm = {
  name: '',
  essence: '',
  dimensions: '',
  stockActuel: 0,
  unit: 'm²',
}

interface DebitSheetLine {
  materialId: string
  requiredQty: number
}

interface SheetForm {
  title: string
  productionItemId: string
  lines: DebitSheetLine[]
}

const emptySheetForm: SheetForm = {
  title: '',
  productionItemId: '',
  lines: [],
}

interface InventoryForm {
  name: string
  supplier: string
  reference: string
  quantityInStock: number
  unit: string
}

const emptyInventoryForm: InventoryForm = {
  name: '',
  supplier: '',
  reference: '',
  quantityInStock: 0,
  unit: 'pcs',
}

export default function StockPage({ projects, units, items }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>('materials')

  // ── Materials ──────────────────────────────────────────────────────────────
  const [materials, setMaterials] = useState<Material[]>([])
  const [loadingMaterials, setLoadingMaterials] = useState(false)
  const [showMaterialForm, setShowMaterialForm] = useState(false)
  const [editingMaterial, setEditingMaterial] = useState<Material | null>(null)
  const [matForm, setMatForm] = useState<MaterialForm>(emptyMaterialForm)
  const [savingMat, setSavingMat] = useState(false)

  // ── Debit Sheets ───────────────────────────────────────────────────────────
  const [selectedProjectId, setSelectedProjectId] = useState<string>('')
  const [selectedUnitId, setSelectedUnitId] = useState<string>('')
  const [debitSheets, setDebitSheets] = useState<DebitSheet[]>([])
  const [loadingSheets, setLoadingSheets] = useState(false)
  const [showSheetForm, setShowSheetForm] = useState(false)
  const [editingSheet, setEditingSheet] = useState<DebitSheet | null>(null)
  const [sheetForm, setSheetForm] = useState<SheetForm>(emptySheetForm)
  const [savingSheet, setSavingSheet] = useState(false)

  // ── Transit stock and requirements ─────────────────────────────────────────
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([])
  const [requirements, setRequirements] = useState<ProjectRequirement[]>([])
  const [inventoryForm, setInventoryForm] = useState<InventoryForm>(emptyInventoryForm)
  const [creatingInventory, setCreatingInventory] = useState(false)
  const [selectedInventoryId, setSelectedInventoryId] = useState<string>('')
  const [requiredQty, setRequiredQty] = useState<number>(1)
  const [savingRequirement, setSavingRequirement] = useState(false)

  // ── Load materials on mount ────────────────────────────────────────────────
  useEffect(() => {
    loadMaterials()
    loadInventoryItems()
  }, [])

  // ── Load debit sheets when unit changes ────────────────────────────────────
  useEffect(() => {
    if (selectedUnitId) {
      loadDebitSheets(selectedUnitId)
      loadRequirements(selectedUnitId)
    } else {
      setDebitSheets([])
      setRequirements([])
    }
  }, [selectedUnitId])

  // ── Derived data ───────────────────────────────────────────────────────────
  const unitsForProject = units.filter((u) => u.projectId === selectedProjectId)
  const itemsForUnit = items.filter((i) => i.unitId === selectedUnitId)

  // ── Loaders ────────────────────────────────────────────────────────────────
  const loadMaterials = async () => {
    setLoadingMaterials(true)
    try {
      const res = await materialService.getAll()
      setMaterials(res.data)
    } catch (e) {
      console.error('Erreur chargement matériaux:', e)
    } finally {
      setLoadingMaterials(false)
    }
  }

  const loadDebitSheets = async (unitId: string) => {
    setLoadingSheets(true)
    try {
      const res = await debitSheetService.getByUnit(unitId)
      setDebitSheets(res.data)
    } catch (e) {
      console.error('Erreur chargement feuilles de débit:', e)
    } finally {
      setLoadingSheets(false)
    }
  }

  const loadInventoryItems = async () => {
    try {
      const res = await inventoryItemService.getAll()
      setInventoryItems(res.data)
      if (!selectedInventoryId && res.data.length > 0) {
        setSelectedInventoryId(res.data[0].id)
      }
    } catch (e) {
      console.error('Erreur chargement articles transit:', e)
    }
  }

  const loadRequirements = async (unitId: string) => {
    try {
      const res = await projectRequirementService.getByUnit(unitId)
      setRequirements(res.data)
    } catch (e) {
      console.error('Erreur chargement besoins unite:', e)
    }
  }

  // ── Material CRUD ──────────────────────────────────────────────────────────
  const openCreateMaterial = () => {
    setEditingMaterial(null)
    setMatForm(emptyMaterialForm)
    setShowMaterialForm(true)
  }

  const openEditMaterial = (m: Material) => {
    setEditingMaterial(m)
    setMatForm({
      name: m.name,
      essence: m.essence,
      dimensions: m.dimensions,
      stockActuel: m.stockActuel,
      unit: m.unit,
    })
    setShowMaterialForm(true)
  }

  const handleSaveMaterial = async () => {
    if (!matForm.name.trim()) return
    setSavingMat(true)
    try {
      if (editingMaterial) {
        await materialService.update(editingMaterial.id, matForm)
      } else {
        await materialService.create(matForm)
      }
      await loadMaterials()
      setShowMaterialForm(false)
    } catch (e) {
      console.error('Erreur sauvegarde matériau:', e)
      alert('Erreur lors de la sauvegarde du matériau')
    } finally {
      setSavingMat(false)
    }
  }

  const handleDeleteMaterial = async (id: string) => {
    if (!window.confirm('Supprimer ce matériau ?')) return
    try {
      await materialService.delete(id)
      await loadMaterials()
    } catch (e) {
      console.error('Erreur suppression matériau:', e)
      alert('Erreur lors de la suppression')
    }
  }

  // ── Debit sheet CRUD ───────────────────────────────────────────────────────
  const openCreateSheet = () => {
    setEditingSheet(null)
    setSheetForm(emptySheetForm)
    setShowSheetForm(true)
  }

  const openEditSheet = (sheet: DebitSheet) => {
    setEditingSheet(sheet)
    setSheetForm({
      title: sheet.title,
      productionItemId: sheet.productionItemId ?? '',
      lines: sheet.materials.map((m) => ({
        materialId: m.materialId,
        requiredQty: m.requiredQty,
      })),
    })
    setShowSheetForm(true)
  }

  const handleSaveSheet = async () => {
    if (!sheetForm.title.trim() || !selectedUnitId) return
    if (sheetForm.lines.length === 0) {
      alert('Ajoutez au moins un matériau')
      return
    }
    setSavingSheet(true)
    try {
      const payload = {
        title: sheetForm.title,
        unitId: selectedUnitId,
        productionItemId: sheetForm.productionItemId || undefined,
        materials: sheetForm.lines,
      }
      if (editingSheet) {
        await debitSheetService.update(editingSheet.id, {
          title: sheetForm.title,
          materials: sheetForm.lines,
        })
      } else {
        await debitSheetService.create(payload)
      }
      await loadDebitSheets(selectedUnitId)
      setShowSheetForm(false)
    } catch (e) {
      console.error('Erreur sauvegarde feuille de débit:', e)
      alert('Erreur lors de la sauvegarde')
    } finally {
      setSavingSheet(false)
    }
  }

  const handleDeleteSheet = async (id: string) => {
    if (!window.confirm('Supprimer cette feuille de débit ?')) return
    try {
      await debitSheetService.delete(id)
      if (selectedUnitId) loadDebitSheets(selectedUnitId)
    } catch (e) {
      alert('Erreur lors de la suppression')
    }
  }

  // ── Debit sheet line helpers ───────────────────────────────────────────────
  const addLine = () => {
    if (materials.length === 0) return
    setSheetForm((prev) => ({
      ...prev,
      lines: [...prev.lines, { materialId: materials[0].id, requiredQty: 1 }],
    }))
  }

  const updateLine = (idx: number, field: keyof DebitSheetLine, value: string | number) => {
    setSheetForm((prev) => {
      const lines = [...prev.lines]
      lines[idx] = { ...lines[idx], [field]: value }
      return { ...prev, lines }
    })
  }

  const removeLine = (idx: number) => {
    setSheetForm((prev) => ({
      ...prev,
      lines: prev.lines.filter((_, i) => i !== idx),
    }))
  }

  // ── Stock badge colour ─────────────────────────────────────────────────────
  const stockBadge = (stock: number) => {
    if (stock <= 0) return 'bg-red-100 text-red-700'
    if (stock < 5) return 'bg-amber-100 text-amber-700'
    return 'bg-emerald-100 text-emerald-700'
  }

  const handleCreateInventory = async () => {
    if (!inventoryForm.name.trim() || !inventoryForm.reference.trim()) return
    setCreatingInventory(true)
    try {
      await inventoryItemService.create(inventoryForm)
      setInventoryForm(emptyInventoryForm)
      await loadInventoryItems()
    } catch (e) {
      console.error('Erreur creation article transit:', e)
      alert('Erreur lors de la creation de l article transit')
    } finally {
      setCreatingInventory(false)
    }
  }

  const handleDeleteInventory = async (id: string) => {
    if (!window.confirm('Supprimer cet article de transit ?')) return
    try {
      await inventoryItemService.delete(id)
      await loadInventoryItems()
      if (selectedInventoryId === id) setSelectedInventoryId('')
    } catch (e) {
      alert('Suppression impossible: article utilise dans des besoins unite.')
    }
  }

  const handleAddRequirement = async () => {
    if (!selectedUnitId || !selectedInventoryId || requiredQty <= 0) return
    setSavingRequirement(true)
    try {
      await projectRequirementService.create({
        unitId: selectedUnitId,
        inventoryItemId: selectedInventoryId,
        requiredQty,
      })
      await loadRequirements(selectedUnitId)
    } catch (e) {
      console.error('Erreur creation besoin unite:', e)
      alert('Erreur lors de l ajout du besoin unite (doublon possible)')
    } finally {
      setSavingRequirement(false)
    }
  }

  const handleReceiveRequirement = async (id: string) => {
    try {
      await projectRequirementService.receive(id)
      if (selectedUnitId) await loadRequirements(selectedUnitId)
    } catch (e: any) {
      const msg = e?.response?.data?.error || 'Erreur lors du marquage Recu'
      alert(msg)
    }
  }

  const handleDeleteRequirement = async (id: string) => {
    if (!window.confirm('Supprimer ce besoin unite ?')) return
    try {
      await projectRequirementService.delete(id)
      if (selectedUnitId) await loadRequirements(selectedUnitId)
    } catch {
      alert('Erreur suppression besoin unite')
    }
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <h1 className="text-xl font-bold text-gray-900">Stock &amp; Feuilles de Débit</h1>
          <p className="text-sm text-gray-500 mt-0.5">Matériaux bruts, plans de débit et réception des commandes fournisseurs</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tabs */}
        <div className="flex border-b border-gray-200 mb-8">
          <button
            onClick={() => setActiveTab('materials')}
            className={`px-6 py-3 font-medium text-sm transition-colors border-b-2 -mb-px ${
              activeTab === 'materials'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <span className="flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
              </svg>
              Matériaux ({materials.length})
            </span>
          </button>
          <button
            onClick={() => setActiveTab('debitSheets')}
            className={`px-6 py-3 font-medium text-sm transition-colors border-b-2 -mb-px ${
              activeTab === 'debitSheets'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <span className="flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              Feuilles de Débit
            </span>
          </button>
          <button
            onClick={() => setActiveTab('transit')}
            className={`px-6 py-3 font-medium text-sm transition-colors border-b-2 -mb-px ${
              activeTab === 'transit'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <span className="flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
              Réception fournisseurs
            </span>
          </button>
        </div>

        {/* ════ TAB MATÉRIAUX ════ */}
        {activeTab === 'materials' && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Stock de matériaux</h2>
                <p className="text-sm text-gray-500 mt-0.5">Gérez votre stock de panneaux et profilés</p>
              </div>
              <button
                onClick={openCreateMaterial}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 font-medium transition-colors flex items-center gap-2 shadow-sm"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Nouveau matériau
              </button>
            </div>

            {loadingMaterials ? (
              <div className="text-center py-16 text-gray-400">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-3" />
                Chargement...
              </div>
            ) : materials.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-xl border border-gray-200 shadow-sm">
                <svg className="w-12 h-12 text-gray-300 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
                <p className="text-gray-500 font-medium">Aucun matériau enregistré</p>
                <p className="text-gray-400 text-sm mt-1">Créez votre premier matériau pour commencer</p>
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left px-5 py-3 font-semibold text-gray-600">Désignation</th>
                      <th className="text-left px-5 py-3 font-semibold text-gray-600">Essence</th>
                      <th className="text-left px-5 py-3 font-semibold text-gray-600">Dimensions</th>
                      <th className="text-left px-5 py-3 font-semibold text-gray-600">Stock actuel</th>
                      <th className="text-left px-5 py-3 font-semibold text-gray-600">Unité</th>
                      <th className="px-5 py-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {materials.map((m) => (
                      <tr key={m.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-5 py-3 font-medium text-gray-900">{m.name}</td>
                        <td className="px-5 py-3 text-gray-600">{m.essence}</td>
                        <td className="px-5 py-3 text-gray-600 font-mono text-xs">{m.dimensions}</td>
                        <td className="px-5 py-3">
                          <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${stockBadge(m.stockActuel)}`}>
                            {m.stockActuel}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-gray-500">{m.unit}</td>
                        <td className="px-5 py-3 text-right">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => openEditMaterial(m)}
                              className="text-blue-600 hover:text-blue-800 p-1.5 rounded hover:bg-blue-50 transition-colors"
                              title="Modifier"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                            </button>
                            <button
                              onClick={() => handleDeleteMaterial(m.id)}
                              className="text-red-500 hover:text-red-700 p-1.5 rounded hover:bg-red-50 transition-colors"
                              title="Supprimer"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ════ TAB FEUILLES DE DÉBIT ════ */}
        {activeTab === 'debitSheets' && (
          <div>
            {/* Sélecteurs projet / unité */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 mb-6">
              <h3 className="text-sm font-semibold text-gray-700 mb-4">Sélectionner une unité</h3>
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">Projet</label>
                  <select
                    value={selectedProjectId}
                    onChange={(e) => {
                      setSelectedProjectId(e.target.value)
                      setSelectedUnitId('')
                    }}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">-- Choisir un projet --</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} – {p.clientName}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">Unité</label>
                  <select
                    value={selectedUnitId}
                    onChange={(e) => setSelectedUnitId(e.target.value)}
                    disabled={!selectedProjectId}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 disabled:text-gray-400"
                  >
                    <option value="">-- Choisir une unité --</option>
                    {unitsForProject.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.unitIdentifier}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Debit sheets listing */}
            {selectedUnitId ? (
              <>
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-lg font-semibold text-gray-900">
                    Feuilles de débit
                    {debitSheets.length > 0 && (
                      <span className="ml-2 text-sm font-normal text-gray-500">({debitSheets.length})</span>
                    )}
                  </h2>
                  <button
                    onClick={openCreateSheet}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 font-medium transition-colors flex items-center gap-2 shadow-sm"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Nouvelle feuille
                  </button>
                </div>

                {loadingSheets ? (
                  <div className="text-center py-12 text-gray-400">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-3" />
                    Chargement...
                  </div>
                ) : debitSheets.length === 0 ? (
                  <div className="text-center py-12 bg-white rounded-xl border border-gray-200 shadow-sm">
                    <svg className="w-10 h-10 text-gray-300 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                    <p className="text-gray-500 font-medium">Aucune feuille de débit pour cette unité</p>
                  </div>
                ) : (
                  <div className="grid gap-4">
                    {debitSheets.map((sheet) => {
                      const linkedItem = items.find((i) => i.id === sheet.productionItemId)
                      return (
                        <div key={sheet.id} className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
                          <div className="flex justify-between items-start mb-3">
                            <div>
                              <h3 className="font-semibold text-gray-900">{sheet.title}</h3>
                              {linkedItem && (
                                <p className="text-xs text-blue-600 mt-0.5 flex items-center gap-1">
                                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                                  </svg>
                                  Lié à : {linkedItem.designation}
                                </p>
                              )}
                            </div>
                            <div className="flex gap-2">
                              <button
                                onClick={() => openEditSheet(sheet)}
                                className="text-blue-600 hover:text-blue-800 p-1.5 rounded hover:bg-blue-50 transition-colors"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                              </button>
                              <button
                                onClick={() => handleDeleteSheet(sheet.id)}
                                className="text-red-500 hover:text-red-700 p-1.5 rounded hover:bg-red-50 transition-colors"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                              </button>
                            </div>
                          </div>
                          {sheet.materials.length > 0 ? (
                            <table className="w-full text-xs mt-2">
                              <thead>
                                <tr className="text-gray-500">
                                  <th className="text-left pb-1 font-medium">Matériau</th>
                                  <th className="text-left pb-1 font-medium">Essence</th>
                                  <th className="text-left pb-1 font-medium">Dimensions</th>
                                  <th className="text-right pb-1 font-medium">Qté requise</th>
                                  <th className="text-right pb-1 font-medium">Stock</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-50">
                                {sheet.materials.map((line) => (
                                  <tr key={line.materialId} className="text-gray-700">
                                    <td className="py-1.5 font-medium">{line.material.name}</td>
                                    <td className="py-1.5">{line.material.essence}</td>
                                    <td className="py-1.5 font-mono">{line.material.dimensions}</td>
                                    <td className="py-1.5 text-right">
                                      {line.requiredQty} {line.material.unit}
                                    </td>
                                    <td className="py-1.5 text-right">
                                      <span className={`px-1.5 py-0.5 rounded text-xs font-semibold ${stockBadge(line.material.stockActuel)}`}>
                                        {line.material.stockActuel} {line.material.unit}
                                      </span>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          ) : (
                            <p className="text-xs text-gray-400 italic">Aucune ligne de matériau</p>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-16 text-gray-400">
                <svg className="w-12 h-12 mx-auto mb-3 opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
                <p className="font-medium">Sélectionnez un projet et une unité</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'transit' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
                <h3 className="text-base font-semibold text-gray-900 mb-3">Enregistrer une réception fournisseur</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input value={inventoryForm.name} onChange={(e) => setInventoryForm((p) => ({ ...p, name: e.target.value }))} placeholder="Article" className="border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                  <input value={inventoryForm.supplier} onChange={(e) => setInventoryForm((p) => ({ ...p, supplier: e.target.value }))} placeholder="Fournisseur" className="border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                  <input value={inventoryForm.reference} onChange={(e) => setInventoryForm((p) => ({ ...p, reference: e.target.value }))} placeholder="Reference" className="border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                  <input type="number" min="0" step="0.01" value={inventoryForm.quantityInStock} onChange={(e) => setInventoryForm((p) => ({ ...p, quantityInStock: Number(e.target.value) }))} placeholder="Quantite" className="border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                  <input value={inventoryForm.unit} onChange={(e) => setInventoryForm((p) => ({ ...p, unit: e.target.value }))} placeholder="Unite" className="border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <button onClick={handleCreateInventory} disabled={creatingInventory} className="mt-4 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
                  {creatingInventory ? 'Ajout...' : 'Enregistrer la réception'}
                </button>
              </div>

              <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
                <h3 className="text-base font-semibold text-gray-900 mb-3">Lier un article à une unité</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select value={selectedProjectId} onChange={(e) => { setSelectedProjectId(e.target.value); setSelectedUnitId('') }} className="border border-gray-300 rounded-lg px-3 py-2 text-sm">
                    <option value="">Projet</option>
                    {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                  <select value={selectedUnitId} onChange={(e) => setSelectedUnitId(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2 text-sm" disabled={!selectedProjectId}>
                    <option value="">Unite</option>
                    {unitsForProject.map((u) => <option key={u.id} value={u.id}>{u.unitIdentifier}</option>)}
                  </select>
                  <select value={selectedInventoryId} onChange={(e) => setSelectedInventoryId(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2 text-sm">
                    <option value="">Article transit</option>
                    {inventoryItems.map((inv) => <option key={inv.id} value={inv.id}>{inv.name} ({inv.reference})</option>)}
                  </select>
                  <input type="number" min="0.01" step="0.01" value={requiredQty} onChange={(e) => setRequiredQty(Number(e.target.value))} className="border border-gray-300 rounded-lg px-3 py-2 text-sm" placeholder="Quantite requise" />
                </div>
                <button onClick={handleAddRequirement} disabled={savingRequirement || !selectedUnitId || !selectedInventoryId} className="mt-4 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50">
                  {savingRequirement ? 'Ajout...' : 'Ajouter besoin unite'}
                </button>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-5 py-3 border-b border-gray-200 flex items-center justify-between">
                <h3 className="text-base font-semibold text-gray-900">Articles reçus en stock</h3>
                <span className="text-xs text-gray-500">{inventoryItems.length} article(s)</span>
              </div>
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="text-left px-4 py-2.5">Article</th>
                    <th className="text-left px-4 py-2.5">Fournisseur</th>
                    <th className="text-left px-4 py-2.5">Reference</th>
                    <th className="text-right px-4 py-2.5">Stock</th>
                    <th className="text-left px-4 py-2.5">Unite</th>
                    <th className="px-4 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {inventoryItems.map((inv) => (
                    <tr key={inv.id}>
                      <td className="px-4 py-2.5 font-medium text-gray-900">{inv.name}</td>
                      <td className="px-4 py-2.5 text-gray-600">{inv.supplier}</td>
                      <td className="px-4 py-2.5 text-gray-600">{inv.reference}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-gray-800">{inv.quantityInStock}</td>
                      <td className="px-4 py-2.5 text-gray-500">{inv.unit}</td>
                      <td className="px-4 py-2.5 text-right">
                        <button onClick={() => handleDeleteInventory(inv.id)} className="text-red-500 hover:text-red-700 text-xs">Supprimer</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-5 py-3 border-b border-gray-200 flex items-center justify-between">
                <h3 className="text-base font-semibold text-gray-900">Besoins de l'unite</h3>
                <span className={`text-xs px-2 py-1 rounded-full ${requirements.length > 0 && requirements.every((r) => r.isReceived && r.receivedQty >= r.requiredQty) ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                  {requirements.length > 0 && requirements.every((r) => r.isReceived && r.receivedQty >= r.requiredQty)
                    ? 'Pret pour pose'
                    : 'Articles manquants'}
                </span>
              </div>
              {!selectedUnitId ? (
                <div className="px-5 py-8 text-sm text-gray-500">Selectionnez une unite pour voir ses besoins.</div>
              ) : requirements.length === 0 ? (
                <div className="px-5 py-8 text-sm text-gray-500">Aucun besoin defini pour cette unite.</div>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-gray-600">
                    <tr>
                      <th className="text-left px-4 py-2.5">Article</th>
                      <th className="text-left px-4 py-2.5">Reference</th>
                      <th className="text-right px-4 py-2.5">Requis</th>
                      <th className="text-right px-4 py-2.5">Recu</th>
                      <th className="text-center px-4 py-2.5">Etat</th>
                      <th className="px-4 py-2.5" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {requirements.map((req) => {
                      const ok = req.isReceived && req.receivedQty >= req.requiredQty
                      return (
                        <tr key={req.id}>
                          <td className="px-4 py-2.5 font-medium text-gray-900">{req.inventoryItem.name}</td>
                          <td className="px-4 py-2.5 text-gray-600">{req.inventoryItem.reference}</td>
                          <td className="px-4 py-2.5 text-right text-gray-800">{req.requiredQty} {req.inventoryItem.unit}</td>
                          <td className="px-4 py-2.5 text-right text-gray-800">{req.receivedQty} {req.inventoryItem.unit}</td>
                          <td className="px-4 py-2.5 text-center">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${ok ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                              {ok ? 'Recu' : 'Manquant'}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-right space-x-2">
                            {!ok && (
                              <button onClick={() => handleReceiveRequirement(req.id)} className="text-emerald-600 hover:text-emerald-700 text-xs font-medium">Marquer recu</button>
                            )}
                            <button onClick={() => handleDeleteRequirement(req.id)} className="text-red-500 hover:text-red-700 text-xs">Supprimer</button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ════ MODAL MATÉRIAU ════ */}
      {showMaterialForm && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
              <h2 className="text-lg font-semibold text-gray-900">
                {editingMaterial ? 'Modifier le matériau' : 'Nouveau matériau'}
              </h2>
              <button onClick={() => setShowMaterialForm(false)} className="text-gray-400 hover:text-gray-600">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Désignation *</label>
                <input
                  type="text"
                  value={matForm.name}
                  onChange={(e) => setMatForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Ex: Panneau MDF 19mm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Essence / Matière</label>
                <input
                  type="text"
                  value={matForm.essence}
                  onChange={(e) => setMatForm((p) => ({ ...p, essence: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Ex: MDF, Chêne, Mélaminé..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Dimensions</label>
                <input
                  type="text"
                  value={matForm.dimensions}
                  onChange={(e) => setMatForm((p) => ({ ...p, dimensions: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Ex: 2440x1220x19"
                />
              </div>
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Stock actuel *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={matForm.stockActuel}
                    onChange={(e) => setMatForm((p) => ({ ...p, stockActuel: parseFloat(e.target.value) || 0 }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Unité</label>
                  <select
                    value={matForm.unit}
                    onChange={(e) => setMatForm((p) => ({ ...p, unit: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {['m²', 'ml', 'pcs', 'kg', 'l', 'feuille'].map((u) => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
              <button
                onClick={() => setShowMaterialForm(false)}
                className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={handleSaveMaterial}
                disabled={savingMat || !matForm.name.trim()}
                className="px-5 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium transition-colors"
              >
                {savingMat ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ════ MODAL FEUILLE DE DÉBIT ════ */}
      {showSheetForm && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-start justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl my-8">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center sticky top-0 bg-white rounded-t-2xl z-10">
              <h2 className="text-lg font-semibold text-gray-900">
                {editingSheet ? 'Modifier la feuille de débit' : 'Nouvelle feuille de débit'}
              </h2>
              <button onClick={() => setShowSheetForm(false)} className="text-gray-400 hover:text-gray-600">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="px-6 py-5 space-y-5">
              {/* Titre */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Titre *</label>
                <input
                  type="text"
                  value={sheetForm.title}
                  onChange={(e) => setSheetForm((p) => ({ ...p, title: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Ex: Débit armoire salon"
                />
              </div>

              {/* Lien élément de production (optionnel) */}
              {itemsForUnit.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Lier à un élément de production
                    <span className="text-gray-400 font-normal ml-1">(optionnel)</span>
                  </label>
                  <select
                    value={sheetForm.productionItemId}
                    onChange={(e) => setSheetForm((p) => ({ ...p, productionItemId: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">-- Aucun --</option>
                    {itemsForUnit.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.designation} — {item.dimensions}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Lignes de matériaux */}
              <div>
                <div className="flex justify-between items-center mb-3">
                  <label className="text-sm font-medium text-gray-700">Matériaux *</label>
                  <button
                    onClick={addLine}
                    disabled={materials.length === 0}
                    className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1 disabled:opacity-40"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Ajouter un matériau
                  </button>
                </div>
                {materials.length === 0 && (
                  <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    Créez d'abord des matériaux dans l'onglet "Matériaux"
                  </p>
                )}
                {sheetForm.lines.length === 0 && materials.length > 0 && (
                  <p className="text-xs text-gray-400 italic text-center py-3 border border-dashed border-gray-200 rounded-lg">
                    Aucune ligne — cliquez "Ajouter un matériau"
                  </p>
                )}
                <div className="space-y-2">
                  {sheetForm.lines.map((line, idx) => {
                    const mat = materials.find((m) => m.id === line.materialId)
                    return (
                      <div key={idx} className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
                        <select
                          value={line.materialId}
                          onChange={(e) => updateLine(idx, 'materialId', e.target.value)}
                          className="flex-1 border border-gray-300 rounded-md px-2 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                        >
                          {materials.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name} ({m.dimensions})
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min="0.01"
                          step="0.01"
                          value={line.requiredQty}
                          onChange={(e) => updateLine(idx, 'requiredQty', parseFloat(e.target.value) || 0)}
                          className="w-20 border border-gray-300 rounded-md px-2 py-1.5 text-sm text-right focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                        />
                        <span className="text-xs text-gray-500 w-8 shrink-0">{mat?.unit ?? ''}</span>
                        <button
                          onClick={() => removeLine(idx)}
                          className="text-red-400 hover:text-red-600 shrink-0"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
              <button
                onClick={() => setShowSheetForm(false)}
                className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={handleSaveSheet}
                disabled={savingSheet || !sheetForm.title.trim()}
                className="px-5 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium transition-colors"
              >
                {savingSheet ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
