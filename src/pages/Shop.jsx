
import { useEffect, useState } from 'react'
import { Search, SlidersHorizontal, Leaf } from 'lucide-react'
import { supabase } from '../lib/supabase'
import ProductCard from '../components/ProductCard'

function Shop() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [sort, setSort] = useState('newest')

  useEffect(() => {
    let active = true

    async function fetchProducts() {
      setLoading(true)
      setLoadError('')

      try {
        const [productsResult, categoriesResult] = await Promise.all([
          supabase
            .from('products')
            .select('*')
            .eq('is_active', true)
            .order('created_at', { ascending: false }),
          supabase
            .from('categories')
            .select('id, name')
            .order('name', { ascending: true })
        ])

        if (!active) return

        if (productsResult.error) {
          throw productsResult.error
        }

        setProducts(productsResult.data || [])

        if (categoriesResult.error) {
          console.error('Categories error:', categoriesResult.error.message)
        } else {
          setCategories(categoriesResult.data || [])
        }
      } catch (error) {
        console.error('Products loading error:', error)
        if (active) {
          setLoadError(error.message || 'An unexpected error occurred.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    fetchProducts()

    return () => {
      active = false
    }
  }, [reloadKey])

  const categoryNames = categories.length
    ? categories.map(item => item.name)
    : [...new Set(products.map(product => product.category).filter(Boolean))]

  const filteredProducts = products
    .filter((product) => {
      const term = search.trim().toLowerCase()
      const categoryName = categories.find(
        item => String(item.id) === String(product.category_id)
      )?.name || product.category

      const matchesSearch = [
        product.name,
        product.description,
        categoryName
      ].some(value => String(value || '').toLowerCase().includes(term))

      const matchesCategory = category === 'All' || categoryName === category

      return matchesSearch && matchesCategory
    })
    .sort((a, b) => {
      if (sort === 'price-low') return Number(a.price) - Number(b.price)
      if (sort === 'price-high') return Number(b.price) - Number(a.price)
      if (sort === 'eco-score') return Number(b.eco_score || 0) - Number(a.eco_score || 0)
      return new Date(b.created_at || 0) - new Date(a.created_at || 0)
    })

  return (
    <main className="min-h-screen bg-[#f7f8f2] px-4 py-10 sm:px-6 sm:py-14 lg:px-8">

      <div className="max-w-7xl mx-auto">

        <div className="mb-10 text-center sm:mb-12">
          <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-green-700">
            DISCOVER ECO-FRIENDLY LIVING
          </span>

          <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-green-950 md:text-5xl">
            Explore Our Collection
          </h1>

          <p className="mt-4 text-slate-600">
            Make better choices for yourself and the planet.
          </p>
        </div>

        <div className="mb-7 flex flex-col justify-between gap-3 md:flex-row">

          <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 md:w-96">
            <Search className="shrink-0 text-slate-400" size={19} />

            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, description, or category..."
              aria-label="Search products by name, description, or category"
              className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
            />
          </label>

          <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
            <SlidersHorizontal size={19} />
            <span className="font-semibold">Sort by</span>
            <select
              value={sort}
              onChange={event => setSort(event.target.value)}
              className="min-w-36 bg-transparent font-semibold text-green-900 outline-none"
              aria-label="Sort products"
            >
              <option value="newest">Newest</option>
              <option value="price-low">Price: low to high</option>
              <option value="price-high">Price: high to low</option>
              <option value="eco-score">Highest Eco Score</option>
            </select>
          </label>

        </div>

        <div className="mb-8 flex flex-wrap gap-2.5">
          {['All', ...categoryNames].map((item) => (
            <button
              key={item}
              onClick={() => setCategory(item)}
              aria-pressed={category === item}
              className={`rounded-full border px-4 py-2.5 text-sm font-bold transition ${
                category === item
                  ? 'border-green-800 bg-green-800 text-white shadow-sm'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-green-200 hover:bg-green-50'
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="text-center py-20">Loading products...</p>
        ) : loadError ? (
          <div
            role="alert"
            className="bg-white rounded-2xl p-10 text-center border border-red-100"
          >
            <h2 className="text-xl font-bold text-gray-900">
              We couldn’t load the product collection
            </h2>
            <p className="text-gray-600 mt-3">{loadError}</p>
            <button
              type="button"
              onClick={() => setReloadKey(key => key + 1)}
              className="mt-6 bg-green-700 text-white px-6 py-3 rounded-xl hover:bg-green-800"
            >
              Try again
            </button>
          </div>
        ) : filteredProducts.length > 0 ? (
          <>
            <p className="mb-5 text-sm font-medium text-slate-600" aria-live="polite">
              Showing {filteredProducts.length} of {products.length} products
            </p>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  categoryName={categories.find(
                    item => String(item.id) === String(product.category_id)
                  )?.name}
                />
              ))}
            </div>
          </>
        ) : (
          <div className="rounded-3xl border border-slate-100 bg-white px-6 py-14 text-center shadow-sm sm:px-12">
            <Leaf className="mx-auto text-green-700" size={45} />

            <h2 className="mt-5 text-2xl font-extrabold text-green-950">
              No Products Found
            </h2>

            <p className="mt-3 text-slate-600">
              No products match those filters. Try another keyword or clear your filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('')
                setCategory('All')
              }}
              className="mt-6 rounded-xl bg-green-800 px-5 py-3 font-semibold text-white transition hover:bg-green-950"
            >
              Clear search and filters
            </button>
          </div>
        )}

      </div>

    </main>
  )
}

export default Shop
