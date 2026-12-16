
import { supabase } from './supabase'

// Register customer
export async function registerUser(fullName, email, password) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName
      }
    }
  })

  if (error) throw error

  return data
}

// Login customer
export async function loginUser(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  })

  if (error) throw error

  return data
}

// Logout customer
export async function logoutUser() {
  const { error } = await supabase.auth.signOut()

  if (error) throw error
}

export async function checkAdminAccess() {
  const { data, error } = await supabase.rpc('is_admin')

  if (error) throw error

  return data === true
}

// Get current user
export async function getCurrentUser() {
  const { data, error } = await supabase.auth.getUser()

  if (error) throw error

  return data.user
}

// Password reset
export async function resetPassword(email) {
  const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/reset-password`
  })

  if (error) throw error

  return data
}

export async function updatePassword(password) {
  const { data, error } = await supabase.auth.updateUser({ password })

  if (error) throw error

  return data
}
