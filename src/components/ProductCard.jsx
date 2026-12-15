
import { useCart } from '../context/CartContext'
import { ShoppingCart, Heart } from 'lucide-react'

function ProductCard({ product }) {
  const { addToCart } = useCart()

  return (
    <div className="bg-white rounded-2xl shadow-sm hover:shadow-lg transition overflow-hidden">

      <div className="relative bg-green-50">
        <img
          src={product.image_url || '/placeholder.png'}
          alt={product.name}
          className="w-full h-56 object-cover"
        />

        <button
          type="button"
          aria-label="Add to wishlist"
          className="absolute top-4 right-4 bg-white p-3 rounded-full shadow"
        >
          <Heart size={19} className="text-green-700" />
        </button>
      </div>

      <div className="p-5">
        <p className="text-xs uppercase text-green-700 font-semibold">
          {product.category || 'Sustainable'}
        </p>

        <h3 className="text-lg font-bold mt-2">
          {product.name}
        </h3>

        <p className="text-green-800 font-bold text-xl mt-3">
          ₹{Number(product.price || 0).toFixed(2)}
        </p>

        <button
          onClick={() => addToCart(product)}
          className="mt-5 w-full flex items-center justify-center gap-2 bg-green-700 text-white rounded-xl py-3 hover:bg-green-800"
        >
          <ShoppingCart size={18} />
          Add to Cart
        </button>
      </div>
    </div>
  )
}

export default ProductCard
