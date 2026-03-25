import { useEffect, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { api } from '../api/client'
import { DataTable } from '../components/DataTable'
import { Modal } from '../components/Modal'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { CopyableKey } from '../components/CopyableKey'
import type { ApiKey, ApiKeyCreated, Tenant } from '../types'

export function ApiKeysPage() {
  const [keys, setKeys] = useState<ApiKey[]>([])
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [revokeTarget, setRevokeTarget] = useState<ApiKey | null>(null)
  const [createdKey, setCreatedKey] = useState<string | null>(null)

  // Form
  const [formName, setFormName] = useState('')
  const [formRole, setFormRole] = useState<'admin' | 'tenant'>('admin')
  const [formTenantId, setFormTenantId] = useState('')

  useEffect(() => { loadData() }, [])

  async function loadData() {
    setLoading(true)
    const [keyRes, tenantRes] = await Promise.all([
      api.get<{ keys: ApiKey[] }>('/auth/keys'),
      api.get<{ tenants: Tenant[] }>('/tenants'),
    ])
    setKeys(keyRes.keys)
    setTenants(tenantRes.tenants)
    setLoading(false)
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    const body: Record<string, unknown> = { name: formName, role: formRole }
    if (formRole === 'tenant') body.tenant_id = formTenantId

    const res = await api.post<ApiKeyCreated>('/auth/keys', body)
    setCreatedKey(res.key)
    setFormName('')
    setFormRole('admin')
    setFormTenantId('')
    loadData()
  }

  async function handleRevoke() {
    if (!revokeTarget) return
    await api.delete(`/auth/keys/${revokeTarget.id}`)
    setRevokeTarget(null)
    loadData()
  }

  const tenantMap = Object.fromEntries(tenants.map((t) => [t.id, t.display_name]))

  if (loading) return <div className="text-gray-500">Loading...</div>

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">API Keys</h1>
        <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700">
          <Plus size={16} /> Create Key
        </button>
      </div>

      <DataTable
        columns={[
          { key: 'key_prefix', label: 'Prefix', render: (k: ApiKey) => <code className="text-xs font-mono bg-gray-100 px-1 rounded">{k.key_prefix}...</code> },
          { key: 'name', label: 'Name' },
          { key: 'role', label: 'Role', render: (k: ApiKey) => (
            <span className={`text-xs px-2 py-1 rounded-full ${k.role === 'admin' ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'}`}>{k.role}</span>
          )},
          { key: 'tenant_id', label: 'Tenant', render: (k: ApiKey) => k.tenant_id ? tenantMap[k.tenant_id] || k.tenant_id : '-' },
          { key: 'created_at', label: 'Created', render: (k: ApiKey) => new Date(k.created_at).toLocaleDateString() },
          { key: 'last_used_at', label: 'Last Used', render: (k: ApiKey) => k.last_used_at ? new Date(k.last_used_at).toLocaleDateString() : 'Never' },
          { key: 'actions', label: '', render: (k: ApiKey) => (
            <button onClick={(e) => { e.stopPropagation(); setRevokeTarget(k) }} className="text-gray-400 hover:text-red-600">
              <Trash2 size={16} />
            </button>
          )},
        ]}
        data={keys}
        emptyMessage="No API keys yet."
      />

      <Modal title="Create API Key" open={showCreate} onClose={() => { setShowCreate(false); setCreatedKey(null) }}>
        {createdKey ? (
          <div>
            <CopyableKey apiKey={createdKey} />
            <div className="flex justify-end mt-4">
              <button onClick={() => { setShowCreate(false); setCreatedKey(null) }} className="px-4 py-2 text-sm text-white bg-blue-600 rounded-md">Done</button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCreate}>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Key Name</label>
                <input value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="e.g. CI Pipeline"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                <select value={formRole} onChange={(e) => setFormRole(e.target.value as 'admin' | 'tenant')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="admin">Admin</option>
                  <option value="tenant">Tenant</option>
                </select>
              </div>
              {formRole === 'tenant' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tenant</label>
                  <select value={formTenantId} onChange={(e) => setFormTenantId(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" required>
                    <option value="">Select tenant...</option>
                    {tenants.map((t) => (
                      <option key={t.id} value={t.id}>{t.display_name}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 text-sm text-gray-700 bg-gray-100 rounded-md">Cancel</button>
              <button type="submit" className="px-4 py-2 text-sm text-white bg-blue-600 rounded-md hover:bg-blue-700">Create</button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog open={!!revokeTarget} title="Revoke API Key"
        message={`Revoke key "${revokeTarget?.name}" (${revokeTarget?.key_prefix}...)? This cannot be undone.`}
        confirmLabel="Revoke" destructive onConfirm={handleRevoke} onCancel={() => setRevokeTarget(null)} />
    </div>
  )
}
