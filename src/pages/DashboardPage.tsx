import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Users, Database, Table2, KeyRound, Plus } from 'lucide-react'
import { api } from '../api/client'
import { StatCard } from '../components/StatCard'
import type { Tenant, ApiKey } from '../types'

interface Stats {
  tenants: number
  databases: number
  tables: number
  keys: number
}

export function DashboardPage() {
  const [stats, setStats] = useState<Stats>({ tenants: 0, databases: 0, tables: 0, keys: 0 })
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    loadDashboard()
  }, [])

  async function loadDashboard() {
    try {
      const [tenantsRes, keysRes] = await Promise.all([
        api.get<{ tenants: Tenant[] }>('/tenants'),
        api.get<{ keys: ApiKey[] }>('/auth/keys'),
      ])

      setTenants(tenantsRes.tenants)

      // Count databases and tables across all tenants
      let dbCount = 0
      let tableCount = 0
      for (const t of tenantsRes.tenants) {
        try {
          const detail = await api.get<{ resources: { databases: number } }>(`/tenants/${t.id}`)
          dbCount += detail.resources.databases

          const dbs = await api.get<{ databases: { id: string }[] }>(`/tenants/${t.id}/databases`)
          for (const db of dbs.databases) {
            const tables = await api.get<{ tables: unknown[] }>(`/tenants/${t.id}/databases/${db.id}/tables`)
            tableCount += tables.tables.length
          }
        } catch {
          // tenant may have no databases
        }
      }

      setStats({
        tenants: tenantsRes.tenants.length,
        databases: dbCount,
        tables: tableCount,
        keys: keysRes.keys.length,
      })
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <div className="text-gray-500">Loading dashboard...</div>
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <button
          onClick={() => navigate('/tenants')}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700"
        >
          <Plus size={16} /> New Tenant
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Tenants" value={stats.tenants} icon={<Users size={24} />} />
        <StatCard label="Databases" value={stats.databases} icon={<Database size={24} />} />
        <StatCard label="Tables" value={stats.tables} icon={<Table2 size={24} />} />
        <StatCard label="API Keys" value={stats.keys} icon={<KeyRound size={24} />} />
      </div>

      {tenants.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Tenants</h2>
          <div className="bg-white rounded-lg border border-gray-200 divide-y">
            {tenants.map((t) => (
              <div
                key={t.id}
                onClick={() => navigate(`/tenants/${t.id}`)}
                className="px-4 py-3 flex items-center justify-between cursor-pointer hover:bg-gray-50"
              >
                <div>
                  <p className="font-medium text-gray-900">{t.display_name}</p>
                  <p className="text-sm text-gray-500">{t.namespace}</p>
                </div>
                <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
                  {t.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
