import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Award, CalendarDays, CheckCircle2, LoaderCircle, Mail, Save, UserRound } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import AccountNavigation from '../components/AccountNavigation'

export default function Profile() {
  const { user } = useAuth()
  const [profile, setProfile] = useState(null)
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [pointsBalance, setPointsBalance] = useState(0)
  const [pointsLoading, setPointsLoading] = useState(true)
  const [pointsError, setPointsError] = useState('')

  useEffect(() => {
    let active = true

    async function loadProfile() {
      const { data, error: profileError } = await supabase
        .from('profiles')
        .select('id, full_name, email, phone, role, created_at')
        .eq('id', user.id)
        .maybeSingle()

      if (!active) return

      if (profileError) {
        setError(profileError.message)
      } else if (!data) {
        setError('Your customer profile could not be found. Please sign out and sign in again.')
      } else {
        setProfile(data)
        setFullName(data.full_name || '')
        setPhone(data.phone || '')
      }

      setLoading(false)
    }

    loadProfile().catch(loadError => {
      console.error('Profile loading error:', loadError)
      if (!active) return
      setError(loadError.message || 'Unable to load your profile.')
      setLoading(false)
    })

    return () => {
      active = false
    }
  }, [user])

  useEffect(() => {
    let active = true

    async function loadPoints() {
      try {
        const { data, error: balanceError } = await supabase.rpc('get_reward_balance')
        if (balanceError) throw balanceError
        if (active) setPointsBalance(Math.max(0, Number(data) || 0))
      } catch (balanceError) {
        console.error('Profile rewards loading error:', balanceError)
        if (active) setPointsError(balanceError.message || 'Unable to load your points.')
      } finally {
        if (active) setPointsLoading(false)
      }
    }

    loadPoints()
    return () => {
      active = false
    }
  }, [user])

  const handleSubmit = async event => {
    event.preventDefault()
    setError('')

    const trimmedName = fullName.trim()
    if (!trimmedName) {
      setError('Please enter your full name.')
      return
    }

    setSaving(true)
    try {
      const { data, error: updateError } = await supabase
        .from('profiles')
        .update({ full_name: trimmedName, phone: phone.trim() })
        .eq('id', user.id)
        .select('id, full_name, email, phone, role, created_at')
        .single()

      if (updateError) throw updateError

      setProfile(data)
      setFullName(data.full_name || '')
      setPhone(data.phone || '')
      toast.success('Your profile has been updated.')
    } catch (updateError) {
      console.error('Profile update error:', updateError)
      setError(updateError.message || 'Unable to save your profile.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-green-800" role="status">
        <LoaderCircle className="animate-spin" />
        Loading your profile...
      </div>
    )
  }

  return (
    <main className="min-h-[60vh] bg-[#f7f8f2] px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <AccountNavigation />

        <header className="mb-8">
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-green-700">Your account</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-green-950 sm:text-4xl">My Profile</h1>
          <p className="mt-2 text-slate-600">Manage the customer details used for your EcoCart account.</p>
        </header>

        {error && (
          <p className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">
            {error}
          </p>
        )}

        {profile && (
          <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
            <section className="h-fit rounded-2xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
              <div className="grid size-16 place-items-center rounded-2xl bg-green-50 text-green-800">
                <UserRound size={30} />
              </div>
              <h2 className="mt-5 text-xl font-bold text-green-950">{profile.full_name || 'EcoCart customer'}</h2>
              <p className="mt-1 break-all text-sm text-slate-600">{profile.email || user.email}</p>
              <div className="mt-6 space-y-3 border-t border-slate-100 pt-5 text-sm">
                <p className="flex items-center gap-2 text-slate-600">
                  <Mail size={16} className="text-green-700" />
                  {profile.role === 'admin' ? 'Administrator account' : 'Customer account'}
                </p>
                <p className="flex items-center gap-2 text-slate-600">
                  <CalendarDays size={16} className="text-green-700" />
                  Member since {new Date(profile.created_at).toLocaleDateString('en-IN', {
                    month: 'long',
                    year: 'numeric'
                  })}
                </p>
              </div>
              <div className="mt-6 rounded-xl border border-green-100 bg-green-50 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-green-900">
                  <Award size={17} />
                  Available green points
                </div>
                <p className="mt-2 text-2xl font-extrabold text-green-950" aria-live="polite">
                  {pointsLoading ? 'Checking...' : pointsError ? 'Unavailable' : pointsBalance}
                </p>
                <p className="mt-1 text-xs leading-5 text-green-800">
                  {pointsError || 'Earn 1 point per full ₹100 after an order is delivered.'}
                </p>
                <Link to="/impact" className="mt-3 inline-flex text-sm font-semibold text-green-900 underline underline-offset-2">
                  View points activity
                </Link>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
              <h2 className="text-xl font-bold text-green-950">Personal information</h2>
              <p className="mt-1 text-sm text-slate-600">Your email address is managed securely by sign-in.</p>
              <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                <div>
                  <label htmlFor="profile-name" className="mb-2 block text-sm font-semibold text-slate-800">
                    Full name
                  </label>
                  <input
                    id="profile-name"
                    autoComplete="name"
                    required
                    value={fullName}
                    onChange={event => setFullName(event.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 focus:border-green-600 focus:outline-none focus:ring-4 focus:ring-green-100"
                  />
                </div>
                <div>
                  <label htmlFor="profile-phone" className="mb-2 block text-sm font-semibold text-slate-800">
                    Phone number
                  </label>
                  <input
                    id="profile-phone"
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={event => setPhone(event.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 focus:border-green-600 focus:outline-none focus:ring-4 focus:ring-green-100"
                  />
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-green-800 px-5 py-3 font-semibold text-white transition hover:bg-green-950 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? <LoaderCircle size={17} className="animate-spin" /> : <Save size={17} />}
                  {saving ? 'Saving...' : 'Save changes'}
                </button>
                {profile && !error && (
                  <p className="flex items-center gap-2 text-xs text-slate-500">
                    <CheckCircle2 size={15} className="text-green-700" />
                    Changes are saved to your secure EcoCart profile.
                  </p>
                )}
              </form>
            </section>
          </div>
        )}
      </div>
    </main>
  )
}
