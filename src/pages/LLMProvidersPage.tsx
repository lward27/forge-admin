import { useEffect, useState } from 'react'
import { Plus, Trash2, Pencil } from 'lucide-react'
import { api } from '../api/client'
import { DataTable } from '../components/DataTable'
import { Modal } from '../components/Modal'
import { ConfirmDialog } from '../components/ConfirmDialog'

interface LLMProvider {
  id: string
  name: string
  api_url: string
  model: string
  pricing_input: number
  pricing_output: number
  is_active: boolean
  created_at: string
}

export function LLMProvidersPage() {
  const [providers, setProviders] = useState<LLMProvider[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [editTarget, setEditTarget] = useState<LLMProvider | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<LLMProvider | null>(null)

  // Form
  const [formName, setFormName] = useState('')
  const [formUrl, setFormUrl] = useState('')
  const [formKey, setFormKey] = useState('')
  const [formModel, setFormModel] = useState('')
  const [formPricingIn, setFormPricingIn] = useState('0')
  const [formPricingOut, setFormPricingOut] = useState('0')
  const [formError, setFormError] = useState('')

  useEffect(() => { loadProviders() }, [])

  async function loadProviders() {
    setLoading(true)
    const res = await api.get<{ providers: LLMProvider[] }>('/admin/llm-providers')
    setProviders(res.providers)
    setLoading(false)
  }

  function openCreate() {
    setFormName(''); setFormUrl(''); setFormKey(''); setFormModel('')
    setFormPricingIn('0'); setFormPricingOut('0'); setFormError('')
    setEditTarget(null)
    setShowCreate(true)
  }

  function openEdit(p: LLMProvider) {
    setFormName(p.name); setFormUrl(p.api_url); setFormKey(''); setFormModel(p.model)
    setFormPricingIn(String(p.pricing_input)); setFormPricingOut(String(p.pricing_output))
    setFormError('')
    setEditTarget(p)
    setShowCreate(true)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setFormError('')
    try {
      const body: Record<string, unknown> = {
        name: formName, api_url: formUrl, model: formModel,
        pricing_input: parseFloat(formPricingIn), pricing_output: parseFloat(formPricingOut),
      }
      if (formKey) body.api_key = formKey

      if (editTarget) {
        await api.put(`/admin/llm-providers/${editTarget.id}`, body)
      } else {
        await api.post('/admin/llm-providers', body)
      }
      setShowCreate(false)
      loadProviders()
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed')
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    await api.delete(`/admin/llm-providers/${deleteTarget.id}`)
    setDeleteTarget(null)
    loadProviders()
  }

  if (loading) return <div className="text-gray-500">Loading...</div>

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">LLM Providers</h1>
        <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700">
          <Plus size={16} /> Add Provider
        </button>
      </div>

      <DataTable
        columns={[
          { key: 'name', label: 'Name' },
          { key: 'model', label: 'Model' },
          { key: 'api_url', label: 'API URL', render: (p: LLMProvider) => <span className="text-xs font-mono text-gray-500">{p.api_url}</span> },
          { key: 'pricing_input', label: 'Input $/1M', render: (p: LLMProvider) => `$${p.pricing_input}` },
          { key: 'pricing_output', label: 'Output $/1M', render: (p: LLMProvider) => `$${p.pricing_output}` },
          { key: 'is_active', label: 'Active', render: (p: LLMProvider) => (
            <span className={`text-xs px-2 py-1 rounded-full ${p.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
              {p.is_active ? 'Active' : 'Inactive'}
            </span>
          )},
          { key: 'actions', label: '', render: (p: LLMProvider) => (
            <div className="flex gap-2">
              <button onClick={(e) => { e.stopPropagation(); openEdit(p) }} className="text-gray-400 hover:text-blue-600"><Pencil size={16} /></button>
              <button onClick={(e) => { e.stopPropagation(); setDeleteTarget(p) }} className="text-gray-400 hover:text-red-600"><Trash2 size={16} /></button>
            </div>
          )},
        ]}
        data={providers}
        emptyMessage="No LLM providers configured yet."
      />

      <Modal title={editTarget ? 'Edit Provider' : 'Add LLM Provider'} open={showCreate} onClose={() => setShowCreate(false)}>
        <form onSubmit={handleSave}>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
              <input value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="Claude Sonnet"
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">API URL</label>
              <input value={formUrl} onChange={(e) => setFormUrl(e.target.value)} placeholder="https://api.anthropic.com/v1"
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">API Key {editTarget && '(leave blank to keep current)'}</label>
              <input value={formKey} onChange={(e) => setFormKey(e.target.value)} type="password" placeholder="sk-..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" required={!editTarget} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Model</label>
              <input value={formModel} onChange={(e) => setFormModel(e.target.value)} placeholder="claude-sonnet-4-20250514"
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Input Price ($/1M tokens)</label>
                <input value={formPricingIn} onChange={(e) => setFormPricingIn(e.target.value)} type="number" step="0.01"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Output Price ($/1M tokens)</label>
                <input value={formPricingOut} onChange={(e) => setFormPricingOut(e.target.value)} type="number" step="0.01"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" />
              </div>
            </div>
            {formError && <p className="text-red-600 text-sm">{formError}</p>}
          </div>
          <div className="flex justify-end gap-3 mt-6">
            <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 text-sm text-gray-700 bg-gray-100 rounded-md">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm text-white bg-blue-600 rounded-md hover:bg-blue-700">{editTarget ? 'Save' : 'Create'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={!!deleteTarget} title="Delete Provider"
        message={`Delete "${deleteTarget?.name}"? Tenants using this provider will lose AI access.`}
        confirmLabel="Delete" destructive onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} />
    </div>
  )
}
