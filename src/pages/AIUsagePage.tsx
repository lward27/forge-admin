import { useEffect, useState } from 'react'
import { api } from '../api/client'
import { StatCard } from '../components/StatCard'
import { Activity, DollarSign, ArrowUpRight, ArrowDownRight } from 'lucide-react'

interface UsageRecord {
  id: string
  tenant_id: string
  tenant_name: string
  input_tokens: number
  output_tokens: number
  cost: number
  created_at: string
}

interface UsageResponse {
  total_cost: number
  total_input_tokens: number
  total_output_tokens: number
  records: UsageRecord[]
}

export function AIUsagePage() {
  const [usage, setUsage] = useState<UsageResponse | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get<UsageResponse>('/admin/ai-usage')
      .then(setUsage)
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="text-gray-500">Loading...</div>
  if (!usage) return <div className="text-gray-500">Failed to load usage data</div>

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">AI Usage</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Total Cost" value={`$${usage.total_cost.toFixed(4)}`} icon={<DollarSign size={24} />} />
        <StatCard label="Total Requests" value={usage.records.length} icon={<Activity size={24} />} />
        <StatCard label="Input Tokens" value={usage.total_input_tokens.toLocaleString()} icon={<ArrowUpRight size={24} />} />
        <StatCard label="Output Tokens" value={usage.total_output_tokens.toLocaleString()} icon={<ArrowDownRight size={24} />} />
      </div>

      <h2 className="text-lg font-semibold text-gray-900 mb-3">Recent Requests</h2>
      {usage.records.length === 0 ? (
        <div className="text-center py-12 text-gray-500 bg-white rounded-lg border border-gray-200">
          No AI usage recorded yet.
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tenant</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Input Tokens</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Output Tokens</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {usage.records.map(r => (
                <tr key={r.id}>
                  <td className="px-4 py-3 text-sm text-gray-700">{new Date(r.created_at).toLocaleString()}</td>
                  <td className="px-4 py-3 text-sm text-gray-700">{r.tenant_name}</td>
                  <td className="px-4 py-3 text-sm text-gray-700">{r.input_tokens.toLocaleString()}</td>
                  <td className="px-4 py-3 text-sm text-gray-700">{r.output_tokens.toLocaleString()}</td>
                  <td className="px-4 py-3 text-sm text-gray-700">${r.cost.toFixed(6)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
