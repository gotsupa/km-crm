'use client'

import { useCallback, useEffect, useState } from 'react'

import { apiClient } from '@/lib/axios'

interface User {
  email: string
  name: string
  picture: string
}

export function useAuth() {
  const [user, setUser] = useState<null | User>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  const checkAuth = useCallback(async () => {
    try {
      const { data } = await apiClient.get('/api/auth/session')
      if (data.authenticated) {
        setUser(data.user)
        setIsAuthenticated(true)
      } else {
        setUser(null)
        setIsAuthenticated(false)
      }
    } catch {
      setUser(null)
      setIsAuthenticated(false)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    checkAuth()
  }, [checkAuth])

  const login = () => {
    window.location.href = '/api/auth/google'
  }

  const logout = async () => {
    await apiClient.delete('/api/auth/session')
    setUser(null)
    setIsAuthenticated(false)
  }

  return { checkAuth, isAuthenticated, isLoading, login, logout, user }
}
