
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Leaf,
  Search,
  Truck,
  ShieldCheck,
  Recycle,
  Heart
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import ProductCard from '../components/ProductCard'

function Home() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => {
    async function fetchProducts() {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('is_active', true)
        .limit(8)

      if (error) {
        console.error('Product loading error:', error.message)
      } else {
        setProducts(data || [])
      }

      setLoading(false)
    }

    fetchProducts()
  }, [])

  const filteredProducts = products.filter((product) =>
    product.name.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <main className="bg-[#fafaf6] text-[#203c2e]">

      {/* HERO SECTION */}
      <section className="px-6 md:px-16 py-20 md:py-28 bg-green-50">
        <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-12 items-center">

          <div>
            <span className="inline-flex items-center gap-2 bg-white px-4 py-2 rounded-full text-green-700 text-sm font-medium">
              <Leaf size={17} />
              Sustainable Living Starts Here
            </span>

            <h1 className="text-5xl md:text-7xl font-bold leading-tight mt-7">
              Shop Green.
              <span className="block text-green-700">
                Live Clean.
              </span>
              Make an Impact.
            </h1>

            <p className="text-gray-600 text-lg mt-6 max-w-lg">
              Discover thoughtfully selected eco-friendly products
              that make everyday living more sustainable.
            </p>

            <div className="flex flex-wrap gap-4 mt-8">
              <Link
                to="/shop"
                className="bg-green-700 text-white px-7 py-4 rounded-xl font-semibold hover:bg-green-800 flex items-center gap-2"
              >
                Shop Now <ArrowRight size={18} />
              </Link>

              <Link
                to="/register"
                className="border border-green-700 text-green-800 px-7 py-4 rounded-xl font-semibold hover:bg-green-100"
              >
                Join EcoCart
              </Link>
            </div>
          </div>

          <div className="relative">
            <img
              src="/hero.png"
              alt="Sustainable EcoCart products"
              className="w-full h-105 object-cover rounded-3xl shadow-xl"
            />
            <div className="absolute bottom-5 left-5 bg-white p-4 rounded-2xl shadow-lg">
              <p className="text-green-700 font-bold">
                Choose Better.
              </p>
              <p className="text-sm text-gray-500">
                Live More Sustainably.
              </p>
            </div>
          </div>

        </div>
      </section>

      {/* BENEFITS */}
      <section className="max-w-7xl mx-auto px-6 md:px-16 py-12">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">

          {[
            { icon: Leaf, title: 'Eco-Friendly', text: 'Thoughtful sustainable products' },
            { icon: Truck, title: 'Reliable Delivery', text: 'Convenient doorstep delivery' },
            { icon: ShieldCheck, title: 'Secure Shopping', text: 'Protected customer accounts' },
            { icon: Recycle, title: 'Less Waste', text: 'Encouraging reusable choices' }
          ].map((item) => (
            <div key={item.title} className="flex gap-4 items-center">
              <div className="bg-green-100 p-4 rounded-xl">
                <item.icon className="text-green-700" size={25} />
              </div>
              <div>
                <h3 className="font-bold">{item.title}</h3>
                <p className="text-gray-500 text-sm">{item.text}</p>
              </div>
            </div>
          ))}

        </div>
      </section>

      {/* PRODUCT SECTION */}
      <section className="max-w-7xl mx-auto px-6 md:px-16 py-16">

        <div className="flex flex-wrap justify-between items-center gap-5 mb-10">
          <div>
            <p className="text-green-700 font-semibold">
              OUR COLLECTION
            </p>
            <h2 className="text-3xl md:text-4xl font-bold mt-2">
              Featured Products
            </h2>
          </div>

          <Link
            to="/shop"
            className="flex items-center gap-2 text-green-700 font-semibold"
          >
            View All <ArrowRight size={18} />
          </Link>
        </div>

        <div className="flex items-center gap-3 bg-white border rounded-xl px-4 py-3 mb-8 max-w-md">
          <Search className="text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Search sustainable products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full outline-none"
          />
        </div>

        {loading ? (
          <p className="text-center py-12">Loading products...</p>
        ) : filteredProducts.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="text-center bg-white rounded-2xl p-12">
            <Leaf className="mx-auto text-green-700" size={40} />
            <h3 className="text-xl font-bold mt-4">
              {search ? 'No matching products found' : 'Products Coming Soon'}
            </h3>
            <p className="text-gray-500 mt-2">
              {search
                ? 'Try searching for another product.'
                : 'Our sustainable collection will appear here.'}
            </p>
          </div>
        )}

      </section>

      {/* GREEN REWARDS */}
      <section className="bg-green-900 text-white px-6 md:px-16 py-16">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">

          <div>
            <div className="flex items-center gap-2 text-green-300">
              <Heart size={22} />
              GREEN REWARDS
            </div>

            <h2 className="text-3xl md:text-4xl font-bold mt-4">
              Every Green Choice Matters.
            </h2>

            <p className="text-green-100 mt-4 max-w-xl">
              Shop sustainably, collect reward points and
              make a positive difference.
            </p>
          </div>

          <Link
            to="/register"
            className="bg-white text-green-900 px-8 py-4 rounded-xl font-bold hover:bg-green-100"
          >
            Join EcoCart Today
          </Link>

        </div>
      </section>

    </main>
  )
}

export default Home
