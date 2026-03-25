import { useState, useEffect, useCallback } from 'react'

export function useAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null)

  useEffect(() => {
    const key = localStorage.getItem('forge_admin_key')
    setIsAuthenticated(!!key)
  }, [])

  const login = useCallback((key: string) => {
    localStorage.setItem('forge_admin_key', key)
    setIsAuthenticated(true)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('forge_admin_key')
    setIsAuthenticated(false)
  }, [])

  return { isAuthenticated, login, logout }
}
