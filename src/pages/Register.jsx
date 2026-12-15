
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { registerUser } from '../lib/auth'
import { Leaf, User, Mail, Lock } from 'lucide-react'

function Register() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleRegister(e) {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (password.length < 8) {
      setError('Password must contain at least 8 characters.')
      return
    }

    setLoading(true)

    try {
      const data = await registerUser(fullName, email, password)

      if (data.user && !data.session) {
        setSuccess('Registration successful! Please check your email to confirm your account.')
      } else {
        setSuccess('Account created successfully! You can now log in.')
      }

      setFullName('')
      setEmail('')
      setPassword('')

    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f8f2] flex items-center justify-center p-5">

      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl p-8">

        <Link to="/" className="flex items-center justify-center gap-2 mb-8">
          <Leaf className="text-green-700" size={30} />
          <span className="text-3xl font-bold text-green-800">
            EcoCart
          </span>
        </Link>

        <h1 className="text-2xl font-bold text-center text-gray-800">
          Create Your Account
        </h1>

        <p className="text-center text-gray-500 mt-2 mb-8">
          Start shopping sustainably with EcoCart.
        </p>

        <form onSubmit={handleRegister} className="space-y-5">

          <div>
            <label className="block text-sm font-medium mb-2">
              Full Name
            </label>

            <div className="flex items-center border rounded-xl px-3">
              <User size={18} className="text-gray-400" />

              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full p-3 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Email Address
            </label>

            <div className="flex items-center border rounded-xl px-3">
              <Mail size={18} className="text-gray-400" />

              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="w-full p-3 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Password
            </label>

            <div className="flex items-center border rounded-xl px-3">
              <Lock size={18} className="text-gray-400" />

              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a password"
                className="w-full p-3 outline-none"
              />
            </div>
          </div>

          {error && (
            <p className="text-red-600 text-sm">{error}</p>
          )}

          {success && (
            <p className="text-green-700 text-sm">{success}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-green-700 hover:bg-green-800 text-white py-3 rounded-xl font-semibold disabled:opacity-50"
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>

        </form>

        <p className="text-center text-gray-600 mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-green-700 font-semibold">
            Login
          </Link>
        </p>

      </div>
    </div>
  )
}

export default Register
