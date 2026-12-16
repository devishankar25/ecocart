
import { Link } from 'react-router-dom'
import { Trash2, ShoppingBag, Minus, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { useCart } from '../context/CartContext'

function Cart() {
  const {
    cart,
    loading,
    removeFromCart,
    updateQuantity,
    total
  } = useCart()

  const handleQuantity = async (id, quantity) => {
    const result = await updateQuantity(id, quantity)

    if (result.error) {
      toast.error(result.error)
    }
  }

  const handleRemove = async (id) => {
    const result = await removeFromCart(id)

    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success('Product removed from cart')
    }
  }

  if (loading) {
    return <div className="text-center py-20">Loading cart...</div>
  }

  return (
    <main className="min-h-[60vh] bg-[#f7f8f2] px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-green-700">
          Your EcoCart
        </p>
        <h1 className="mb-8 mt-2 text-3xl font-extrabold tracking-tight text-green-950 sm:text-4xl">
          Your Shopping Cart
        </h1>

        {cart.length === 0 ? (
          <div className="rounded-3xl border border-slate-100 bg-white px-6 py-16 text-center shadow-sm sm:px-12">
            <ShoppingBag size={55} className="mx-auto text-green-700" />

            <h2 className="mt-5 text-2xl font-extrabold text-green-950">
              Your cart is empty
            </h2>

            <p className="mt-3 text-slate-600">
              Discover sustainable products and start shopping.
            </p>

            <Link
              to="/shop"
              className="mt-7 inline-flex items-center justify-center rounded-xl bg-green-800 px-7 py-3 font-semibold text-white transition hover:bg-green-950"
            >
              Continue Shopping
            </Link>
          </div>
        ) : (
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-5">
              {cart.map((item) => {
                const product = item.products

                if (!product) return null

                return (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center gap-5 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"
                  >
                    <img
                      src={product.image_url || '/product-placeholder.svg'}
                      alt={product.name}
                      className="w-24 h-24 object-cover rounded-xl"
                      onError={event => {
                        event.currentTarget.onerror = null
                        event.currentTarget.src = '/product-placeholder.svg'
                      }}
                    />

                    <div className="flex-1">
                      <Link to={`/product/${product.id}`}>
                        <h3 className="font-bold text-lg hover:text-green-700">
                          {product.name}
                        </h3>
                      </Link>

                      <p className="text-green-700 font-semibold mt-2">
                        ₹{Number(product.price || 0).toFixed(2)}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          handleQuantity(item.id, item.quantity - 1)
                        }
                        disabled={item.quantity <= 1}
                        className="p-2 border rounded-lg disabled:opacity-40"
                        aria-label="Decrease quantity"
                      >
                        <Minus size={16} />
                      </button>

                      <span className="font-semibold">
                        {item.quantity}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          handleQuantity(item.id, item.quantity + 1)
                        }
                        disabled={item.quantity >= product.stock}
                        className="p-2 border rounded-lg disabled:opacity-40"
                        aria-label="Increase quantity"
                      >
                        <Plus size={16} />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemove(item.id)}
                      aria-label={`Remove ${product.name}`}
                      className="text-red-500 p-2 hover:bg-red-50 rounded-lg"
                    >
                      <Trash2 size={20} />
                    </button>
                  </div>
                )
              })}
            </div>

            <div className="h-fit rounded-2xl border border-slate-100 bg-white p-6 shadow-sm lg:sticky lg:top-28">
              <h2 className="text-2xl font-bold mb-6">
                Order Summary
              </h2>

              <div className="flex justify-between mb-4">
                <span>Subtotal</span>
                <span>₹{total.toFixed(2)}</span>
              </div>

              <div className="flex justify-between mb-4 text-gray-500">
                <span>Delivery</span>
                <span>Calculated at checkout</span>
              </div>

              <hr className="my-5" />

              <div className="flex justify-between font-bold text-xl">
                <span>Total</span>
                <span className="text-green-700">
                  ₹{total.toFixed(2)}
                </span>
              </div>

              <Link
                to="/checkout"
                className="mt-7 block w-full rounded-xl bg-green-800 py-4 text-center font-bold text-white transition hover:bg-green-950"
              >
                Proceed to Checkout
              </Link>

              <Link
                to="/shop"
                className="block text-center mt-4 text-green-700 hover:underline"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        )}
      </div>
    </main>
  )
}

export default Cart
