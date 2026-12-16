
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle, Truck, ShoppingBag, ShieldCheck } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";

const initialForm = {
  full_name: "",
  phone: "",
  address_line: "",
  city: "",
  state: "",
  postal_code: "",
  country: "India",
};

async function simulateDemoPayment() {
  await new Promise(resolve => window.setTimeout(resolve, 350));
  return { mode: "demo", approved: true };
}

export default function Checkout() {
  const { cart, total, loading, fetchCart } = useCart();
  const { user } = useAuth();

  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [orderId, setOrderId] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [availablePoints, setAvailablePoints] = useState(0);
  const [pointsToRedeem, setPointsToRedeem] = useState(0);
  const [rewardsLoading, setRewardsLoading] = useState(true);
  const [rewardsError, setRewardsError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadRewardBalance() {
      if (!user) {
        setRewardsLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase.rpc("get_reward_balance");
        if (error) throw error;

        if (active) {
          setAvailablePoints(Math.max(0, Number(data) || 0));
        }
      } catch (error) {
        console.error("Reward balance loading error:", error);
        if (active) {
          setRewardsError(
            "Reward points are temporarily unavailable. You can still place your order without using points."
          );
        }
      } finally {
        if (active) setRewardsLoading(false);
      }
    }

    loadRewardBalance();

    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    let active = true;

    async function loadSavedCustomerDetails() {
      const { data, error } = await supabase
        .from("profiles")
        .select("full_name, phone")
        .eq("id", user.id)
        .maybeSingle();

      if (!active) return;
      if (error) {
        console.error("Checkout profile prefill error:", error);
        return;
      }

      if (data) {
        setForm(previous => ({
          ...previous,
          full_name: previous.full_name || data.full_name || "",
          phone: previous.phone || data.phone || "",
        }));
      }
    }

    loadSavedCustomerDetails().catch(error => {
      console.error("Checkout profile prefill error:", error);
    });

    return () => {
      active = false;
    };
  }, [user]);

  const subtotalPaise = Math.round(Number(total) * 100);
  const maxPointsToRedeem = Math.min(
    availablePoints,
    Math.floor(subtotalPaise / 20),
    Math.max(0, Math.floor((subtotalPaise - 100) / 10))
  );
  const discountAmount = pointsToRedeem / 10;

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (!cart || cart.length === 0) {
      setErrorMessage("Your cart is empty.");
      return;
    }

    const requiredFields = [
      "full_name",
      "phone",
      "address_line",
      "city",
      "state",
      "postal_code",
    ];

    const hasEmptyField = requiredFields.some(
      (field) => !form[field].trim()
    );

    if (hasEmptyField) {
      setErrorMessage("Please complete all shipping fields.");
      return;
    }

    const phoneRegex = /^[0-9+\-\s()]{7,20}$/;

    if (!phoneRegex.test(form.phone.trim())) {
      setErrorMessage("Please enter a valid phone number.");
      return;
    }

    setSubmitting(true);

    try {
      await simulateDemoPayment()
      const { data, error } = await supabase.rpc("place_order", {
        p_shipping_address: form,
        p_points_to_redeem: pointsToRedeem,
      });

      if (error) throw error;

      const placedOrderId = Number(data);
      if (!Number.isInteger(placedOrderId)) {
        throw new Error("The order was saved, but EcoCart did not return an order number.");
      }

      setOrderId(placedOrderId);
      setSuccess(true);

      await fetchCart();
    } catch (error) {
      console.error("Checkout error:", error);

      setErrorMessage(
        error.message || "Something went wrong while placing your order."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <p className="text-gray-600">Loading checkout...</p>
      </div>
    );
  }

  // Order confirmation
  if (success) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
        <div className="max-w-lg w-full bg-white rounded-2xl shadow-lg p-8 text-center">
          <CheckCircle
            size={64}
            className="text-green-600 mx-auto mb-5"
          />

          <h1 className="text-3xl font-bold text-gray-900 mb-3">
            Demo Order Placed
          </h1>

          <p className="text-gray-600 mb-4">
            Your order has been saved to EcoCart. This is a payment simulation for the project demo; no money was charged.
          </p>

          <div className="bg-green-50 rounded-xl p-4 mb-6">
            <p className="text-sm text-gray-600">Your Order ID</p>
            <p className="text-xl font-bold text-green-700">
              #{orderId}
            </p>
          </div>

          <Link
            to="/orders"
            className="inline-block w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-lg transition"
          >
            View My Orders
          </Link>

          <Link
            to="/shop"
            className="inline-block mt-4 text-green-700 hover:underline"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  // Empty cart
  if (!cart || cart.length === 0) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 text-center">
        <ShoppingBag size={64} className="text-gray-300 mb-4" />

        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Your Cart is Empty
        </h1>

        <p className="text-gray-600 mb-6">
          Add some sustainable products before checking out.
        </p>

        <Link
          to="/shop"
          className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-semibold"
        >
          Explore Products
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-[60vh] bg-[#f7f8f2] px-4 py-10 sm:py-14">
      <div className="max-w-6xl mx-auto">

        <div className="mb-8">
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-green-700">
            Almost there
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-green-950">
            Checkout
          </h1>

          <p className="text-gray-600 mt-2">
            Complete your shipping details, then place a demo order. No real payment is collected.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Shipping form */}
          <div className="lg:col-span-2">
            <form
              onSubmit={handleSubmit}
              className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-8"
            >
              <div className="flex items-center gap-3 mb-6">
                <Truck className="text-green-600" size={25} />

                <h2 className="text-xl font-bold text-gray-900">
                  Shipping Information
                </h2>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 mb-5"
                >
                  {errorMessage}
                </div>
              )}
              {rewardsError && (
                <p className="mb-5 rounded-lg bg-amber-50 p-3 text-sm text-amber-800" role="status">
                  {rewardsError}
                </p>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                <div className="md:col-span-2">
                  <label
                    htmlFor="full_name"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    Full Name
                  </label>

                  <input
                    id="full_name"
                    name="full_name"
                    type="text"
                    value={form.full_name}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                    autoComplete="name"
                    required
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 focus:border-green-600 focus:outline-none focus:ring-4 focus:ring-green-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="phone"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    Phone Number
                  </label>

                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="Enter phone number"
                    autoComplete="tel"
                    required
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 focus:border-green-600 focus:outline-none focus:ring-4 focus:ring-green-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="postal_code"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    Postal Code
                  </label>

                  <input
                    id="postal_code"
                    name="postal_code"
                    type="text"
                    value={form.postal_code}
                    onChange={handleChange}
                    placeholder="Enter postal code"
                    autoComplete="postal-code"
                    required
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 focus:border-green-600 focus:outline-none focus:ring-4 focus:ring-green-100"
                  />
                </div>

                <div className="md:col-span-2">
                  <label
                    htmlFor="address_line"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    Full Address
                  </label>

                  <textarea
                    id="address_line"
                    name="address_line"
                    value={form.address_line}
                    onChange={handleChange}
                    placeholder="House number, street, area..."
                    rows={3}
                    autoComplete="street-address"
                    required
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 focus:border-green-600 focus:outline-none focus:ring-4 focus:ring-green-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="city"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    City
                  </label>

                  <input
                    id="city"
                    name="city"
                    type="text"
                    value={form.city}
                    onChange={handleChange}
                    placeholder="Enter city"
                    autoComplete="address-level2"
                    required
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 focus:border-green-600 focus:outline-none focus:ring-4 focus:ring-green-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="state"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    State
                  </label>

                  <input
                    id="state"
                    name="state"
                    type="text"
                    value={form.state}
                    onChange={handleChange}
                    placeholder="Enter state"
                    autoComplete="address-level1"
                    required
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 focus:border-green-600 focus:outline-none focus:ring-4 focus:ring-green-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="country"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    Country
                  </label>

                  <input
                    id="country"
                    name="country"
                    type="text"
                    value={form.country}
                    onChange={handleChange}
                    required
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 focus:border-green-600 focus:outline-none focus:ring-4 focus:ring-green-100"
                  />
                </div>

              </div>

              <section className="mt-7 rounded-xl border border-green-100 bg-green-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-green-950">Use Green Rewards</h3>
                    <p className="mt-1 text-sm text-green-800">
                      {rewardsLoading
                        ? "Checking your points..."
                        : `${availablePoints} points available · 100 points = ₹10`}
                    </p>
                  </div>
                  <label className="flex items-center gap-2 text-sm font-medium text-green-900">
                    Points
                    <input
                      type="number"
                      min="0"
                      max={maxPointsToRedeem}
                      step="1"
                      value={pointsToRedeem}
                      disabled={rewardsLoading || rewardsError || maxPointsToRedeem === 0}
                      onChange={event => {
                        const value = Number(event.target.value) || 0;
                        setPointsToRedeem(
                          Math.min(maxPointsToRedeem, Math.max(0, Math.floor(value)))
                        );
                      }}
                      className="w-24 rounded-lg border border-green-200 bg-white px-3 py-2"
                      aria-label="Reward points to redeem"
                    />
                  </label>
                </div>
                <p className="mt-2 text-xs text-green-800">
                  Points can cover up to half of the subtotal. Maximum for this order: {maxPointsToRedeem}.
                </p>
              </section>

              <button
                type="submit"
                disabled={submitting || cart.length === 0}
                className="mt-8 w-full rounded-xl bg-green-800 py-3.5 font-bold text-white transition hover:bg-green-950 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {submitting
                  ? "Completing demo order..."
                  : `Place demo order · ₹${Math.max(0, Number(total) - discountAmount).toFixed(2)}`}
              </button>
              <p className="mt-3 flex items-center justify-center gap-2 text-center text-xs text-slate-500">
                <ShieldCheck size={15} className="text-green-700" />
                Demo only: no payment provider is connected and no money will be charged.
              </p>
            </form>
          </div>

          {/* Order summary */}
          <div className="lg:col-span-1">
            <div className="sticky top-28 h-fit rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">

              <h2 className="text-xl font-bold text-gray-900 mb-6">
                Order Summary
              </h2>

              <div className="space-y-5">
                {cart.map((item) => {
                  const product = item.products;

                  if (!product) return null;

                  return (
                    <div
                      key={item.id}
                      className="flex items-center gap-4"
                    >
                      <img
                        src={product.image_url || "/product-placeholder.svg"}
                        alt={product.name}
                        className="w-16 h-16 rounded-lg object-cover bg-gray-100"
                        onError={event => {
                          event.currentTarget.onerror = null;
                          event.currentTarget.src = "/product-placeholder.svg";
                        }}
                      />

                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-gray-900 truncate">
                          {product.name}
                        </h3>

                        <p className="text-sm text-gray-500">
                          Quantity: {item.quantity}
                        </p>

                        <p className="text-sm font-semibold text-green-700">
                          ₹
                          {(
                            Math.round(Number(product.price) * 100) * item.quantity / 100
                          ).toFixed(2)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-gray-200 mt-6 pt-5 space-y-3">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span>₹{Number(total).toFixed(2)}</span>
                </div>

                {pointsToRedeem > 0 && (
                  <div className="flex justify-between text-green-700">
                    <span>Rewards discount ({pointsToRedeem} points)</span>
                    <span>−₹{discountAmount.toFixed(2)}</span>
                  </div>
                )}

                <div className="flex justify-between text-gray-600">
                  <span>Shipping</span>
                  <span className="font-medium text-green-600">Free</span>
                </div>

                <div className="border-t border-gray-200 pt-4 flex justify-between text-lg font-bold text-gray-900">
                  <span>Total</span>
                  <span>₹{Math.max(0, Number(total) - discountAmount).toFixed(2)}</span>
                </div>
              </div>

              <div className="mt-6 bg-green-50 rounded-lg p-4">
                <p className="text-sm text-green-800">
                  🌱 Thank you for choosing EcoCart and making a positive impact on the planet!
                </p>
              </div>

            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
