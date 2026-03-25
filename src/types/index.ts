export interface Tenant {
  id: string
  name: string
  display_name: string
  namespace: string
  status: string
  resource_limits: Record<string, string>
  created_at: string
}

export interface TenantDetail extends Tenant {
  resources: {
    databases: number
    services: number
    frontends: number
  }
}

export interface Database {
  id: string
  tenant_id: string
  name: string
  pg_database: string
  pg_role: string
  secret_name: string
  status: string
  created_at: string
}

export interface TableDef {
  name: string
  database_id: string
  columns: ColumnDef[]
  created_at: string
}

export interface ColumnDef {
  name: string
  type: string
  nullable: boolean
  primary_key: boolean
  unique: boolean
  default: string | null
}

export interface ApiKey {
  id: string
  key_prefix: string
  name: string
  role: string
  tenant_id: string | null
  is_active: boolean
  created_at: string
  last_used_at: string | null
}

export interface ApiKeyCreated {
  id: string
  key: string
  key_prefix: string
  name: string
  role: string
  tenant_id: string | null
  created_at: string
}
