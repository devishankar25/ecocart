
import { Link } from 'react-router-dom'
import { ShoppingCart, Heart, Leaf } from 'lucide-react'
import { toast } from 'sonner'
import { useCart } from '../context/CartContext'
import { useWishlist } from '../context/WishlistContext'
import { useAuth } from '../context/AuthContext'

function ProductCard({ product, categoryName }) {
  const { user, adminStatus } = useAuth()
  const customerActionsAvailable = !user || adminStatus === 'denied'
  const { addToCart } = useCart()
  const {
    wishlist,
    addToWishlist,
    removeFromWishlist,
    isWishlisted
  } = useWishlist()

  const wishlisted = isWishlisted(product.id)

  const handleWishlist = async () => {
    if (wishlisted) {
      const wishlistItem = wishlist.find(
        item => item.product_id === product.id
      )

      if (wishlistItem) {
        const result = await removeFromWishlist(wishlistItem.id)
        if (result?.error) {
          toast.error(result.error)
        } else {
          toast.success('Removed from wishlist')
        }
      }
    } else {
      const result = await addToWishlist(product.id)

      if (result?.error) {
        toast.error(result.error)
      } else {
        toast.success('Added to wishlist')
      }
    }
  }

  const handleAddToCart = async () => {
    const result = await addToCart(product)

    if (result?.error) {
      toast.error(result.error)
    } else {
      toast.success('Added to cart!')
    }
  }

  return (
    <article className="group overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl">

      <div className="relative aspect-4/3 overflow-hidden bg-green-50">
        <Link to={`/product/${product.id}`}>
          <img
            src={product.image_url || '/product-placeholder.svg'}
            alt={product.name}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            onError={event => {
              event.currentTarget.onerror = null
              event.currentTarget.src = '/product-placeholder.svg'
            }}
          />
        </Link>

        {customerActionsAvailable && (
          <button
            type="button"
            onClick={handleWishlist}
            aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className="absolute right-3 top-3 grid size-10 place-items-center rounded-full bg-white/95 shadow-md transition hover:scale-105"
          >
            <Heart
              size={19}
              className={wishlisted ? 'text-red-500 fill-red-500' : 'text-green-700'}
            />
          </button>
        )}

        {product.eco_score != null && (
          <span className="absolute bottom-3 left-3 flex items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-green-900 shadow-sm">
            <Leaf size={13} />
            Eco Score: {product.eco_score}
          </span>
        )}
      </div>

      <div className="p-5">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-green-700">
          {categoryName || product.category || 'Sustainable'}
        </p>

        <Link to={`/product/${product.id}`}>
          <h3 className="mt-2 min-h-14 text-lg font-bold leading-6 text-slate-900 transition group-hover:text-green-800">
            {product.name}
          </h3>
        </Link>

        <p className="mt-3 text-xl font-extrabold text-green-950">
          ₹{Number(product.price || 0).toFixed(2)}
        </p>

        {Number(product.stock) > 0 && customerActionsAvailable ? (
          <button
            type="button"
            onClick={handleAddToCart}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-green-800 py-3 font-semibold text-white transition hover:bg-green-950"
          >
            <ShoppingCart size={18} />
            Add to Cart
          </button>
        ) : Number(product.stock) > 0 ? (
          <p className="mt-5 rounded-xl bg-slate-50 py-3 text-center text-sm font-semibold text-slate-500">
            Customer account required to shop
          </p>
        ) : (
          <button
            type="button"
            disabled
            className="mt-5 w-full cursor-not-allowed rounded-xl bg-slate-100 py-3 font-semibold text-slate-500"
          >
            Out of Stock
          </button>
        )}
      </div>
    </article>
  )
}

export default ProductCard
