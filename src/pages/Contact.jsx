import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { LoaderCircle, Mail, MessageSquareText, Send } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

function formatDate(value) {
  return new Date(value).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short'
  })
}

export default function Contact() {
  const { user, adminStatus } = useAuth()
  const [name, setName] = useState('')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [requests, setRequests] = useState([])
  const [requestsUserId, setRequestsUserId] = useState(null)
  const [loadedRequestsUserId, setLoadedRequestsUserId] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const isCustomer = Boolean(user) && adminStatus === 'denied'
  const isAdmin = Boolean(user) && adminStatus === 'allowed'
  const loadingRequests = isCustomer && loadedRequestsUserId !== user.id
  const visibleRequests = requestsUserId === user?.id ? requests : []

  useEffect(() => {
    if (!isCustomer) return undefined

    let active = true

    async function loadRequests() {
      const [requestsResult, profileResult] = await Promise.all([
        supabase
          .from('contact_messages')
          .select('id, name, subject, message, status, created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('profiles')
          .select('full_name')
          .eq('id', user.id)
          .maybeSingle()
      ])

      if (!active) return
      if (profileResult.error) {
        console.error('Contact profile prefill error:', profileResult.error)
      } else {
        setName(current => current || profileResult.data?.full_name || '')
      }

      if (requestsResult.error) {
        console.error('Support requests loading error:', requestsResult.error)
        setError(requestsResult.error.message || 'Unable to load your support requests.')
        setRequests([])
      } else {
        setRequests(requestsResult.data || [])
      }
      setRequestsUserId(user.id)
      setLoadedRequestsUserId(user.id)
    }

    loadRequests().catch(loadError => {
      console.error('Support requests loading error:', loadError)
      if (!active) return
      setError(loadError.message || 'Unable to load your support requests.')
      setRequests([])
      setRequestsUserId(user.id)
      setLoadedRequestsUserId(user.id)
    })

    return () => {
      active = false
    }
  }, [isCustomer, user])

  const handleSubmit = async event => {
    event.preventDefault()
    setError('')

    if (!name.trim() || subject.trim().length < 2 || message.trim().length < 10) {
      setError('Enter your name, a topic of at least 2 characters, and a message of at least 10 characters.')
      return
    }

    setSubmitting(true)

    try {
      const { data, error: submitError } = await supabase
        .from('contact_messages')
        .insert({
          user_id: user.id,
          name: name.trim(),
          email: user.email,
          subject: subject.trim(),
          message: message.trim()
        })
        .select('id, name, subject, message, status, created_at')
        .single()

      if (submitError) throw submitError

      setRequests(current => [data, ...current])
      setRequestsUserId(user.id)
      setLoadedRequestsUserId(user.id)
      setSubject('')
      setMessage('')
      toast.success('Your support request has been sent to the EcoCart admin inbox.')
    } catch (submitError) {
      console.error('Support request submission error:', submitError)
      setError(submitError.message || 'Unable to send your support request.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="min-h-[60vh] bg-[#f7f8f2] px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8">
          <p className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.2em] text-green-700">
            <MessageSquareText size={17} /> EcoCart support
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-green-950 sm:text-4xl">Contact us</h1>
          <p className="mt-3 max-w-2xl leading-7 text-slate-600">
            Send a question about your account, products, or order. Support requests are stored securely in EcoCart
            and can be seen only by you and authorized administrators.
          </p>
        </header>

        {error && (
          <p className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">
            {error}
          </p>
        )}

        {isCustomer ? (
          <div className="grid items-start gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
              <h2 className="text-xl font-bold text-green-950">Send a support request</h2>
              <div>
                <label htmlFor="support-name" className="mb-2 block text-sm font-semibold text-slate-800">Your name</label>
                <input
                  id="support-name"
                  required
                  maxLength={100}
                  autoComplete="name"
                  value={name}
                  onChange={event => setName(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 focus:border-green-600 focus:outline-none focus:ring-4 focus:ring-green-100"
                />
              </div>
              <div>
                <label htmlFor="support-email" className="mb-2 block text-sm font-semibold text-slate-800">Account email</label>
                <input
                  id="support-email"
                  type="email"
                  value={user.email || ''}
                  readOnly
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-600"
                />
              </div>
              <div>
                <label htmlFor="support-subject" className="mb-2 block text-sm font-semibold text-slate-800">Topic</label>
                <input
                  id="support-subject"
                  required
                  minLength={2}
                  maxLength={160}
                  value={subject}
                  onChange={event => setSubject(event.target.value)}
                  placeholder="What can we help with?"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 focus:border-green-600 focus:outline-none focus:ring-4 focus:ring-green-100"
                />
              </div>
              <div>
                <label htmlFor="support-message" className="mb-2 block text-sm font-semibold text-slate-800">Message</label>
                <textarea
                  id="support-message"
                  required
                  minLength={10}
                  maxLength={5000}
                  rows={5}
                  value={message}
                  onChange={event => setMessage(event.target.value)}
                  placeholder="Include your order number if your question is about an order."
                  className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 focus:border-green-600 focus:outline-none focus:ring-4 focus:ring-green-100"
                />
                <p className="mt-1 text-right text-xs text-slate-500">{message.length}/5000</p>
                <p className="mt-2 text-xs leading-5 text-slate-500">
                  Please don’t include passwords, payment details, or other sensitive information.
                </p>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-green-800 px-5 py-3 font-semibold text-white transition hover:bg-green-950 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? <LoaderCircle size={17} className="animate-spin" /> : <Send size={17} />}
                {submitting ? 'Sending...' : 'Send request'}
              </button>
              <p className="flex items-center gap-2 text-xs text-slate-500">
                <Mail size={14} /> Replies are handled by the store administrator; no automatic email is sent.
              </p>
            </form>

            <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
              <h2 className="text-xl font-bold text-green-950">Your support requests</h2>
              <p className="mt-1 text-sm text-slate-600">Check whether each request is open or resolved.</p>
              {loadingRequests ? (
                <div className="flex items-center gap-2 py-10 text-sm text-green-800" role="status">
                  <LoaderCircle size={17} className="animate-spin" /> Loading requests...
                </div>
              ) : visibleRequests.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500">Your requests will appear here after you send one.</p>
              ) : (
                <div className="mt-5 space-y-3">
                  {visibleRequests.map(request => (
                    <article key={request.id} className="rounded-xl border border-slate-100 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="font-semibold text-slate-900">{request.subject}</h3>
                          <p className="mt-1 text-xs text-slate-500">{formatDate(request.created_at)}</p>
                        </div>
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                          request.status === 'resolved' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {request.status}
                        </span>
                      </div>
                      <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">{request.message}</p>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : isAdmin ? (
          <section className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
            <h2 className="text-xl font-bold text-green-950">Administrator account</h2>
            <p className="mt-2 text-slate-600">Customer support requests are managed in the administrator workspace.</p>
            <Link to="/admin" className="mt-5 inline-flex rounded-xl bg-green-800 px-5 py-3 font-semibold text-white hover:bg-green-950">
              Open admin dashboard
            </Link>
          </section>
        ) : user ? (
          <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900" role="status">
            Verifying account access...
          </p>
        ) : (
          <section className="rounded-2xl border border-slate-100 bg-white p-8 text-center shadow-sm">
            <h2 className="text-xl font-bold text-green-950">Sign in to contact the team</h2>
            <p className="mt-2 text-slate-600">Sign in so your request can be connected to your account and orders.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link to="/login" state={{ from: { pathname: '/contact' } }} className="rounded-xl bg-green-800 px-5 py-3 font-semibold text-white hover:bg-green-950">
                Customer sign in
              </Link>
              <Link to="/register" className="rounded-xl border border-slate-200 px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50">
                Create account
              </Link>
            </div>
          </section>
        )}
      </div>
    </main>
  )
}
