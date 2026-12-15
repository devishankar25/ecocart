import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'

function App() {
  const [message, setMessage] = useState('Connecting...')
  const [error, setError] = useState('')

  useEffect(() => {
    async function testConnection() {
      const { data, error } = await supabase
        .from('setup_test')
        .select('message')
        .limit(1)

      if (error) {
        setError(error.message)
        setMessage('')
        return
      }

      setMessage(data?.[0]?.message ?? 'No test data found')
    }

    testConnection()
  }, [])

  return (
    <main className="min-h-screen bg-green-50 flex items-center justify-center p-6">
      <div className="bg-white p-8 rounded-2xl shadow-lg">
        <h1 className="text-3xl font-bold text-green-800">
          EcoCart
        </h1>

        {error ? (
          <p className="text-red-600 mt-4">{error}</p>
        ) : (
          <p className="text-green-700 mt-4">{message}</p>
        )}
      </div>
    </main>
  )
}

export default App
