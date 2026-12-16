
import { Link } from 'react-router-dom'
import { Heart, ShoppingCart, Trash2, Leaf } from 'lucide-react'
import { toast } from 'sonner'

import { useWishlist } from '../context/WishlistContext'
import { useCart } from '../context/CartContext'
import AccountNavigation from '../components/AccountNavigation'

export default function Wishlist() {
  const {
    wishlist,
    loading,
    removeFromWishlist
  } = useWishlist()

  const { addToCart } = useCart()

  const handleRemove = async (id) => {
    const result = await removeFromWishlist(id)

    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success('Removed from wishlist')
    }
  }

  const handleAddToCart = async (product) => {
    const result = await addToCart(product, 1)

    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success('Product added to cart!')
    }
  }

  if (loading) {
    return (
      <div className="text-center py-20 text-green-800">
        Loading wishlist...
      </div>
    )
  }

  return (
    <main className="min-h-[60vh] bg-[#f7f8f2]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <AccountNavigation />

        <div className="mb-8 flex items-center gap-3">
          <Heart className="text-green-700" size={30} />

          <h1 className="text-3xl font-extrabold tracking-tight text-green-950">
            My Wishlist
          </h1>
        </div>

        {wishlist.length === 0 ? (
          <div className="rounded-3xl border border-slate-100 bg-white px-6 py-16 text-center shadow-sm sm:px-12">
            <Heart size={55} className="mx-auto text-green-700 mb-4" />

            <h2 className="text-2xl font-extrabold text-green-950">
              Your wishlist is empty
            </h2>

            <p className="mt-2 text-slate-600">
              Save your favourite sustainable products here.
            </p>

            <Link
              to="/shop"
              className="mt-6 inline-flex rounded-xl bg-green-800 px-7 py-3 font-semibold text-white transition hover:bg-green-950"
            >
              Explore Products
            </Link>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">

            {wishlist.map(item => {
              const product = item.products

              if (!product) return null

              return (
                <div
                  key={item.id}
                  className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <Link to={`/product/${product.id}`}>
                    <img
                      src={product.image_url || '/product-placeholder.svg'}
                      alt={product.name}
                      className="w-full h-52 object-cover"
                      onError={event => {
                        event.currentTarget.onerror = null
                        event.currentTarget.src = '/product-placeholder.svg'
                      }}
                    />
                  </Link>

                  <div className="p-5">
                    <Link to={`/product/${product.id}`}>
                      <h3 className="font-bold text-lg hover:text-green-700">
                        {product.name}
                      </h3>
                    </Link>

                    <p className="text-green-800 font-bold text-xl mt-2">
                      ₹{Number(product.price || 0).toFixed(2)}
                    </p>

                    <p className="text-sm text-green-700 mt-2 flex items-center gap-1">
                      <Leaf size={15} />
                      Eco Score: {product.eco_score ?? 0}/100
                    </p>

                    <div className="flex gap-2 mt-5">
                      <button
                        type="button"
                        onClick={() => handleAddToCart(product)}
                        disabled={!product.is_active || product.stock < 1}
                        className="flex-1 bg-green-700 text-white rounded-lg py-2 flex items-center justify-center gap-2 hover:bg-green-800 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <ShoppingCart size={17} />
                        Add to Cart
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRemove(item.id)}
                        className="border border-red-300 text-red-600 rounded-lg p-3 hover:bg-red-50"
                        aria-label="Remove from wishlist"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>

                    {(!product.is_active || product.stock < 1) && (
                      <p className="text-red-600 text-sm mt-2">
                        Currently unavailable
                      </p>
                    )}
                  </div>
                </div>
              )
            })}

          </div>
        )}
      </div>
    </main>
  )
}
