import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Plus, Trash2, ChevronDown, ChevronRight } from 'lucide-react'
import { api } from '../api/client'
import { Modal } from '../components/Modal'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { CopyableKey } from '../components/CopyableKey'
import type { TenantDetail, Database, TableDef, ApiKey, ApiKeyCreated } from '../types'

export function TenantDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [tenant, setTenant] = useState<TenantDetail | null>(null)
  const [databases, setDatabases] = useState<Database[]>([])
  const [tablesByDb, setTablesByDb] = useState<Record<string, TableDef[]>>({})
  const [keys, setKeys] = useState<ApiKey[]>([])
  const [expandedDb, setExpandedDb] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  // Modals
  const [showCreateDb, setShowCreateDb] = useState(false)
  const [dbName, setDbName] = useState('')
  const [dbError, setDbError] = useState('')
  const [deleteDb, setDeleteDb] = useState<Database | null>(null)
  const [showCreateKey, setShowCreateKey] = useState(false)
  const [createdKey, setCreatedKey] = useState<string | null>(null)
  const [keyName, setKeyName] = useState('')
  const [showDeleteTenant, setShowDeleteTenant] = useState(false)

  // LLM
  const [llmConfigs, setLlmConfigs] = useState<{config_id: string; provider: {id: string; name: string; model: string}}[]>([])
  const [allProviders, setAllProviders] = useState<{id: string; name: string; model: string}[]>([])
  const [showAssignLlm, setShowAssignLlm] = useState(false)
  const [selectedProvider, setSelectedProvider] = useState('')

  useEffect(() => { loadAll() }, [id])

  async function loadAll() {
    setLoading(true)
    try {
      const [t, dbRes, keyRes, llmRes, providersRes] = await Promise.all([
        api.get<TenantDetail>(`/tenants/${id}`),
        api.get<{ databases: Database[] }>(`/tenants/${id}/databases`),
        api.get<{ keys: ApiKey[] }>('/auth/keys'),
        api.get<{ llm_configs: any[] }>(`/admin/tenants/${id}/llm`).catch(() => ({ llm_configs: [] })),
        api.get<{ providers: any[] }>('/admin/llm-providers').catch(() => ({ providers: [] })),
      ])
      setTenant(t)
      setDatabases(dbRes.databases)
      setKeys(keyRes.keys.filter((k) => k.tenant_id === id))

      // Load tables for each database
      const tablesMap: Record<string, TableDef[]> = {}
      for (const db of dbRes.databases) {
        try {
          const res = await api.get<{ tables: TableDef[] }>(`/tenants/${id}/databases/${db.id}/tables`)
          tablesMap[db.id] = res.tables
        } catch {
          tablesMap[db.id] = []
        }
      }
      setTablesByDb(tablesMap)
      setLlmConfigs(llmRes.llm_configs)
      setAllProviders(providersRes.providers)
    } finally {
      setLoading(false)
    }
  }

  async function handleCreateDb(e: React.FormEvent) {
    e.preventDefault()
    setDbError('')
    try {
      await api.post(`/tenants/${id}/databases`, { name: dbName })
      setShowCreateDb(false)
      setDbName('')
      loadAll()
    } catch (err) {
      setDbError(err instanceof Error ? err.message : 'Failed')
    }
  }

  async function handleDeleteDb() {
    if (!deleteDb) return
    await api.delete(`/tenants/${id}/databases/${deleteDb.id}`)
    setDeleteDb(null)
    loadAll()
  }

  async function handleCreateKey(e: React.FormEvent) {
    e.preventDefault()
    try {
      const res = await api.post<ApiKeyCreated>('/auth/keys', {
        name: keyName,
        role: 'tenant',
        tenant_id: id,
      })
      setCreatedKey(res.key)
      setKeyName('')
      loadAll()
    } catch {
      // handled by api client
    }
  }

  async function handleDeleteTenant() {
    await api.delete(`/tenants/${id}`)
    navigate('/tenants')
  }

  if (loading || !tenant) return <div className="text-gray-500">Loading...</div>

  return (
    <div>
      <button onClick={() => navigate('/tenants')} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4">
        <ArrowLeft size={16} /> Back to Tenants
      </button>

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{tenant.display_name}</h1>
          <p className="text-sm text-gray-500">{tenant.namespace}</p>
        </div>
        <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">{tenant.status}</span>
      </div>

      {/* Resource Limits */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
        <h2 className="text-sm font-medium text-gray-500 mb-2">Resource Limits</h2>
        <div className="flex gap-6 text-sm">
          <div><span className="text-gray-500">CPU:</span> <span className="font-medium">{tenant.resource_limits.cpu}</span></div>
          <div><span className="text-gray-500">Memory:</span> <span className="font-medium">{tenant.resource_limits.memory}</span></div>
          <div><span className="text-gray-500">Storage:</span> <span className="font-medium">{tenant.resource_limits.storage}</span></div>
        </div>
      </div>

      {/* Databases */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-gray-900">Databases</h2>
          <button onClick={() => setShowCreateDb(true)} className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700">
            <Plus size={16} /> Create Database
          </button>
        </div>
        {databases.length === 0 ? (
          <p className="text-gray-500 text-sm bg-white rounded-lg border p-4">No databases yet.</p>
        ) : (
          <div className="bg-white rounded-lg border border-gray-200 divide-y">
            {databases.map((db) => (
              <div key={db.id}>
                <div className="px-4 py-3 flex items-center justify-between cursor-pointer hover:bg-gray-50"
                  onClick={() => setExpandedDb(expandedDb === db.id ? null : db.id)}>
                  <div className="flex items-center gap-2">
                    {expandedDb === db.id ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    <div>
                      <span className="font-medium text-gray-900">{db.name}</span>
                      <span className="text-xs text-gray-500 ml-2">{db.pg_database}</span>
                    </div>
                  </div>
                  <button onClick={(e) => { e.stopPropagation(); setDeleteDb(db) }} className="text-gray-400 hover:text-red-600">
                    <Trash2 size={16} />
                  </button>
                </div>
                {expandedDb === db.id && (
                  <div className="px-4 pb-3 pl-10">
                    {(tablesByDb[db.id] || []).length === 0 ? (
                      <p className="text-gray-500 text-sm">No tables</p>
                    ) : (
                      <div className="space-y-1">
                        {(tablesByDb[db.id] || []).map((t) => (
                          <div key={t.name} className="text-sm flex items-center justify-between py-1">
                            <span className="text-gray-700">{t.name}</span>
                            <span className="text-xs text-gray-400">{t.columns.length} columns</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* API Keys */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-gray-900">API Keys</h2>
          <button onClick={() => setShowCreateKey(true)} className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700">
            <Plus size={16} /> Generate Key
          </button>
        </div>
        {keys.length === 0 ? (
          <p className="text-gray-500 text-sm bg-white rounded-lg border p-4">No API keys for this tenant.</p>
        ) : (
          <div className="bg-white rounded-lg border border-gray-200 divide-y">
            {keys.map((k) => (
              <div key={k.id} className="px-4 py-3 flex items-center justify-between">
                <div>
                  <span className="font-medium text-gray-900">{k.name}</span>
                  <span className="text-xs text-gray-500 ml-2 font-mono">{k.key_prefix}...</span>
                </div>
                <span className="text-xs text-gray-500">{k.last_used_at ? `Used ${new Date(k.last_used_at).toLocaleDateString()}` : 'Never used'}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* LLM Provider */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-gray-900">AI / LLM Provider</h2>
          <button onClick={() => setShowAssignLlm(true)} className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700">
            <Plus size={16} /> Assign Provider
          </button>
        </div>
        {llmConfigs.length === 0 ? (
          <p className="text-gray-500 text-sm bg-white rounded-lg border p-4">No LLM provider assigned. Tenant cannot use AI features.</p>
        ) : (
          <div className="bg-white rounded-lg border border-gray-200 divide-y">
            {llmConfigs.map(c => (
              <div key={c.config_id} className="px-4 py-3 flex items-center justify-between">
                <div>
                  <span className="font-medium text-gray-900">{c.provider.name}</span>
                  <span className="text-xs text-gray-500 ml-2">{c.provider.model}</span>
                </div>
                <button onClick={async () => {
                  await api.delete(`/admin/tenants/${id}/llm/${c.config_id}`)
                  loadAll()
                }} className="text-gray-400 hover:text-red-600"><Trash2 size={16} /></button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Danger Zone */}
      <div className="border border-red-200 rounded-lg p-4 bg-red-50">
        <h2 className="text-sm font-medium text-red-800 mb-2">Danger Zone</h2>
        <button onClick={() => setShowDeleteTenant(true)} className="px-4 py-2 text-sm text-white bg-red-600 rounded-md hover:bg-red-700">
          Delete Tenant
        </button>
      </div>

      {/* Modals */}
      <Modal title="Create Database" open={showCreateDb} onClose={() => setShowCreateDb(false)}>
        <form onSubmit={handleCreateDb}>
          <label className="block text-sm font-medium text-gray-700 mb-1">Database Name</label>
          <input value={dbName} onChange={(e) => setDbName(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
            placeholder="my_database" className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" required />
          {dbError && <p className="text-red-600 text-sm mt-2">{dbError}</p>}
          <div className="flex justify-end gap-3 mt-4">
            <button type="button" onClick={() => setShowCreateDb(false)} className="px-4 py-2 text-sm text-gray-700 bg-gray-100 rounded-md">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm text-white bg-blue-600 rounded-md hover:bg-blue-700">Create</button>
          </div>
        </form>
      </Modal>

      <Modal title="Generate Tenant API Key" open={showCreateKey} onClose={() => { setShowCreateKey(false); setCreatedKey(null) }}>
        {createdKey ? (
          <div>
            <CopyableKey apiKey={createdKey} />
            <div className="flex justify-end mt-4">
              <button onClick={() => { setShowCreateKey(false); setCreatedKey(null) }} className="px-4 py-2 text-sm text-white bg-blue-600 rounded-md">Done</button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCreateKey}>
            <label className="block text-sm font-medium text-gray-700 mb-1">Key Name</label>
            <input value={keyName} onChange={(e) => setKeyName(e.target.value)} placeholder="e.g. Portal Access"
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" required />
            <div className="flex justify-end gap-3 mt-4">
              <button type="button" onClick={() => setShowCreateKey(false)} className="px-4 py-2 text-sm text-gray-700 bg-gray-100 rounded-md">Cancel</button>
              <button type="submit" className="px-4 py-2 text-sm text-white bg-blue-600 rounded-md hover:bg-blue-700">Generate</button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog open={!!deleteDb} title="Delete Database" message={`Delete "${deleteDb?.name}"? This will drop the PostgreSQL database and all data.`}
        confirmLabel="Delete" destructive onConfirm={handleDeleteDb} onCancel={() => setDeleteDb(null)} />

      <ConfirmDialog open={showDeleteTenant} title="Delete Tenant" message={`Delete "${tenant.display_name}"? This will destroy the namespace and ALL resources.`}
        confirmLabel="Delete Tenant" destructive onConfirm={handleDeleteTenant} onCancel={() => setShowDeleteTenant(false)} />

      <Modal title="Assign LLM Provider" open={showAssignLlm} onClose={() => setShowAssignLlm(false)}>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Provider</label>
          <select value={selectedProvider} onChange={(e) => setSelectedProvider(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm">
            <option value="">Select provider...</option>
            {allProviders.filter(p => !llmConfigs.some(c => c.provider.id === p.id)).map(p => (
              <option key={p.id} value={p.id}>{p.name} ({p.model})</option>
            ))}
          </select>
        </div>
        <div className="flex justify-end gap-3 mt-4">
          <button onClick={() => setShowAssignLlm(false)} className="px-4 py-2 text-sm text-gray-700 bg-gray-100 rounded-md">Cancel</button>
          <button onClick={async () => {
            if (!selectedProvider) return
            await api.post(`/admin/tenants/${id}/llm`, { provider_id: selectedProvider })
            setShowAssignLlm(false)
            setSelectedProvider('')
            loadAll()
          }} className="px-4 py-2 text-sm text-white bg-blue-600 rounded-md hover:bg-blue-700">Assign</button>
        </div>
      </Modal>
    </div>
  )
}
