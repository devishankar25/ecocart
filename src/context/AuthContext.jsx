
import {
  createContext,
  useContext,
  useEffect,
  useState
} from 'react'

import { supabase } from '../lib/supabase'
import {
  loginUser,
  logoutUser,
  registerUser,
  resetPassword,
  checkAdminAccess,
  updatePassword as updateUserPassword
} from '../lib/auth'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [adminCheck, setAdminCheck] = useState({
    userId: null,
    status: 'loading'
  })

  useEffect(() => {
    let mounted = true

    const loadUser = async () => {
      try {
        const {
          data: { session },
          error
        } = await supabase.auth.getSession()

        if (error) throw error

        if (mounted) {
          setUser(session?.user ?? null)
        }
      } catch (error) {
        console.error('Auth initialization error:', error)
      } finally {
        if (mounted) {
          setLoading(false)
        }
      }
    }

    loadUser()

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (mounted) {
          setUser(session?.user ?? null)
          setLoading(false)
        }
      }
    )

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    let active = true

    if (!user) return undefined

    async function loadAdminAccess() {
      try {
        const allowed = await checkAdminAccess()
        if (!active) return
        setAdminCheck({
          userId: user.id,
          status: allowed ? 'allowed' : 'denied'
        })
      } catch (error) {
        if (!active) return
        console.error('Admin permission check failed:', error.message)
        setAdminCheck({ userId: user.id, status: 'error' })
      }
    }

    loadAdminAccess()

    return () => {
      active = false
    }
  }, [user])

  const adminStatus = !user
    ? 'denied'
    : adminCheck.userId === user.id
      ? adminCheck.status
      : 'loading'

  const login = async (email, password) => {
    try {
      const data = await loginUser(email, password)
      return { data, error: null }
    } catch (error) {
      return { data: null, error }
    }
  }

  const register = async (fullName, email, password) => {
    try {
      const data = await registerUser(fullName, email, password)
      return { data, error: null }
    } catch (error) {
      return { data: null, error }
    }
  }

  const sendPasswordReset = async email => {
    try {
      const data = await resetPassword(email)
      return { data, error: null }
    } catch (error) {
      return { data: null, error }
    }
  }

  const updatePassword = async password => {
    try {
      const data = await updateUserPassword(password)
      return { data, error: null }
    } catch (error) {
      return { data: null, error }
    }
  }

  const logout = async () => {
    try {
      await logoutUser()
      return { error: null }
    } catch (error) {
      return { error }
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        adminStatus,
        login,
        register,
        sendPasswordReset,
        updatePassword,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}
