import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Trash2 } from 'lucide-react'
import { api } from '../api/client'
import { DataTable } from '../components/DataTable'
import { Modal } from '../components/Modal'
import { ConfirmDialog } from '../components/ConfirmDialog'
import type { Tenant } from '../types'

export function TenantsPage() {
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Tenant | null>(null)
  const [formName, setFormName] = useState('')
  const [formDisplayName, setFormDisplayName] = useState('')
  const [formError, setFormError] = useState('')
  const navigate = useNavigate()

  useEffect(() => { loadTenants() }, [])

  async function loadTenants() {
    setLoading(true)
    const res = await api.get<{ tenants: Tenant[] }>('/tenants')
    setTenants(res.tenants)
    setLoading(false)
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setFormError('')
    try {
      await api.post('/tenants', { name: formName, display_name: formDisplayName })
      setShowCreate(false)
      setFormName('')
      setFormDisplayName('')
      loadTenants()
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to create tenant')
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    await api.delete(`/tenants/${deleteTarget.id}`)
    setDeleteTarget(null)
    loadTenants()
  }

  if (loading) return <div className="text-gray-500">Loading...</div>

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Tenants</h1>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700"
        >
          <Plus size={16} /> Create Tenant
        </button>
      </div>

      <DataTable
        columns={[
          { key: 'name', label: 'Name' },
          { key: 'display_name', label: 'Display Name' },
          { key: 'namespace', label: 'Namespace' },
          { key: 'status', label: 'Status', render: (t: Tenant) => (
            <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">{t.status}</span>
          )},
          { key: 'created_at', label: 'Created', render: (t: Tenant) => new Date(t.created_at).toLocaleDateString() },
          { key: 'actions', label: '', render: (t: Tenant) => (
            <button
              onClick={(e) => { e.stopPropagation(); setDeleteTarget(t) }}
              className="text-gray-400 hover:text-red-600"
            >
              <Trash2 size={16} />
            </button>
          )},
        ]}
        data={tenants}
        onRowClick={(t) => navigate(`/tenants/${t.id}`)}
        emptyMessage="No tenants yet. Create one to get started."
      />

      <Modal title="Create Tenant" open={showCreate} onClose={() => setShowCreate(false)}>
        <form onSubmit={handleCreate}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name (slug)</label>
              <input
                value={formName}
                onChange={(e) => setFormName(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                placeholder="my-tenant"
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Display Name</label>
              <input
                value={formDisplayName}
                onChange={(e) => setFormDisplayName(e.target.value)}
                placeholder="My Tenant"
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            {formError && <p className="text-red-600 text-sm">{formError}</p>}
          </div>
          <div className="flex justify-end gap-3 mt-6">
            <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 text-sm text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm text-white bg-blue-600 rounded-md hover:bg-blue-700">Create</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Tenant"
        message={`Are you sure you want to delete "${deleteTarget?.display_name}"? This will destroy the namespace and all resources.`}
        confirmLabel="Delete"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
