
import { useEffect, useState } from 'react'
import { Search, SlidersHorizontal, Leaf } from 'lucide-react'
import { supabase } from '../lib/supabase'
import ProductCard from '../components/ProductCard'

function Shop() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')

  useEffect(() => {
    async function fetchProducts() {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Products error:', error.message)
      } else {
        setProducts(data || [])
      }

      setLoading(false)
    }

    fetchProducts()
  }, [])

  const categories = [
    'All',
    'Home',
    'Fashion',
    'Personal Care',
    'Lifestyle'
  ]

  const filteredProducts = products.filter((product) => {
    const matchesSearch = product.name
      .toLowerCase()
      .includes(search.toLowerCase())

    const matchesCategory =
      category === 'All' || product.category === category

    return matchesSearch && matchesCategory
  })

  return (
    <main className="min-h-screen bg-[#fafaf6] px-6 md:px-16 py-12">

      <div className="max-w-7xl mx-auto">

        <div className="text-center mb-12">
          <span className="text-green-700 font-semibold">
            DISCOVER ECO-FRIENDLY LIVING
          </span>

          <h1 className="text-4xl md:text-5xl font-bold mt-4">
            Explore Our Collection
          </h1>

          <p className="text-gray-500 mt-4">
            Make better choices for yourself and the planet.
          </p>
        </div>

        <div className="flex flex-col md:flex-row gap-4 justify-between mb-8">

          <div className="flex items-center gap-3 bg-white border rounded-xl px-4 py-3 md:w-96">
            <Search className="text-gray-400" size={20} />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              className="w-full outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <SlidersHorizontal size={19} />
            <span className="font-medium">Filter products</span>
          </div>

        </div>

        <div className="flex flex-wrap gap-3 mb-10">
          {categories.map((item) => (
            <button
              key={item}
              onClick={() => setCategory(item)}
              className={`px-5 py-3 rounded-xl font-medium transition ${
                category === item
                  ? 'bg-green-700 text-white'
                  : 'bg-white text-gray-700 hover:bg-green-100'
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="text-center py-20">Loading products...</p>
        ) : filteredProducts.length > 0 ? (
          <>
            <p className="text-gray-500 mb-6">
              Showing {filteredProducts.length} products
            </p>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                />
              ))}
            </div>
          </>
        ) : (
          <div className="bg-white rounded-2xl p-16 text-center">
            <Leaf className="mx-auto text-green-700" size={45} />

            <h2 className="text-2xl font-bold mt-5">
              No Products Found
            </h2>

            <p className="text-gray-500 mt-3">
              Try another search or category.
            </p>
          </div>
        )}

      </div>

    </main>
  )
}

export default Shop
