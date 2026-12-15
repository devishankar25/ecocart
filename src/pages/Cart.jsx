
import { Link } from 'react-router-dom'
import { Trash2, ShoppingBag, Minus, Plus } from 'lucide-react'
import { useCart } from '../context/CartContext'

function Cart() {
  const {
    cartItems,
    removeFromCart,
    updateQuantity,
    totalPrice,
    clearCart
  } = useCart()

  return (
    <main className="min-h-screen bg-[#fafaf6] px-6 md:px-16 py-12">

      <div className="max-w-6xl mx-auto">

        <h1 className="text-4xl font-bold text-green-900 mb-10">
          Your Shopping Cart
        </h1>

        {cartItems.length === 0 ? (
          <div className="bg-white rounded-2xl p-16 text-center shadow-sm">
            <ShoppingBag
              size={55}
              className="mx-auto text-green-700"
            />

            <h2 className="text-2xl font-bold mt-5">
              Your cart is empty
            </h2>

            <p className="text-gray-500 mt-3">
              Discover sustainable products and start shopping.
            </p>

            <Link
              to="/shop"
              className="inline-block mt-7 bg-green-700 text-white px-8 py-3 rounded-xl"
            >
              Continue Shopping
            </Link>
          </div>
        ) : (
          <div className="grid lg:grid-cols-3 gap-8">

            <div className="lg:col-span-2 space-y-5">

              {cartItems.map((item) => (
                <div
                  key={item.id}
                  className="bg-white p-5 rounded-2xl flex flex-wrap gap-5 items-center shadow-sm"
                >
                  <img
                    src={item.image_url || '/placeholder.png'}
                    alt={item.name}
                    className="w-24 h-24 object-cover rounded-xl"
                  />

                  <div className="flex-1">
                    <h3 className="font-bold text-lg">
                      {item.name}
                    </h3>

                    <p className="text-green-700 font-semibold mt-2">
                      ₹{Number(item.price).toFixed(2)}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      onClick={() =>
                        updateQuantity(item.id, item.quantity - 1)
                      }
                      disabled={item.quantity <= 1}
                      className="p-2 border rounded-lg disabled:opacity-40"
                    >
                      <Minus size={16} />
                    </button>

                    <span>{item.quantity}</span>

                    <button
                      onClick={() =>
                        updateQuantity(item.id, item.quantity + 1)
                      }
                      className="p-2 border rounded-lg"
                    >
                      <Plus size={16} />
                    </button>
                  </div>

                  <button
                    onClick={() => removeFromCart(item.id)}
                    aria-label={`Remove ${item.name}`}
                    className="text-red-500 p-2"
                  >
                    <Trash2 size={20} />
                  </button>
                </div>
              ))}

            </div>

            <div className="bg-white rounded-2xl p-7 shadow-sm h-fit">

              <h2 className="text-2xl font-bold mb-6">
                Order Summary
              </h2>

              <div className="flex justify-between mb-4">
                <span>Subtotal</span>
                <span>₹{totalPrice.toFixed(2)}</span>
              </div>

              <div className="flex justify-between mb-4 text-gray-500">
                <span>Delivery</span>
                <span>Calculated at checkout</span>
              </div>

              <hr className="my-5" />

              <div className="flex justify-between font-bold text-xl">
                <span>Total</span>
                <span className="text-green-700">
                  ₹{totalPrice.toFixed(2)}
                </span>
              </div>

              <button
                disabled
                className="w-full mt-7 bg-green-700 text-white py-4 rounded-xl font-semibold opacity-60 cursor-not-allowed"
              >
                Checkout Coming Soon
              </button>

              <button
                onClick={clearCart}
                className="w-full mt-3 border border-red-300 text-red-600 py-3 rounded-xl"
              >
                Clear Cart
              </button>

            </div>

          </div>
        )}

      </div>
    </main>
  )
}

export default Cart
