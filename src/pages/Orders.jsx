
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Package, ShoppingBag } from "lucide-react";

import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import AccountNavigation from "../components/AccountNavigation";

export default function Orders() {
  const { user } = useAuth();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function fetchOrders() {
      if (!user) {
        setOrders([]);
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("orders")
        .select(`
          id,
          subtotal_amount,
          discount_amount,
          total_amount,
          status,
          shipping_address,
          created_at,
          order_items (
            id,
            product_name,
            quantity,
            unit_price
          )
        `)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (cancelled) return;

      if (error) {
        setError(error.message);
      } else {
        setOrders(data || []);
      }

      setLoading(false);
    }

    fetchOrders();

    return () => {
      cancelled = true;
    };
  }, [user, reloadKey]);

  const getStatusStyle = (status) => {
    switch (status?.toLowerCase()) {
      case "delivered":
        return "bg-green-100 text-green-800";

      case "shipped":
        return "bg-blue-100 text-blue-800";

      case "cancelled":
        return "bg-red-100 text-red-800";

      case "processing":
        return "bg-yellow-100 text-yellow-800";

      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  if (loading) {
    return (
      <div className="text-center py-20">
        Loading your orders...
      </div>
    );
  }

  return (
    <main className="min-h-[60vh] bg-[#f7f8f2] px-4 py-10 sm:py-14">
    <div className="mx-auto max-w-6xl">
      <AccountNavigation />
      <div className="flex items-center gap-3 mb-8">
        <Package size={32} className="text-green-700" />

        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-green-700">Your account</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-green-950">
            My Orders
          </h1>

          <p className="text-gray-500">
            Track your sustainable purchases.
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800" role="alert">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true)
              setError("")
              setReloadKey(key => key + 1)
            }}
            className="mt-2 font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {error ? null : orders.length === 0 ? (
        <div className="rounded-3xl border border-slate-100 bg-white px-6 py-16 text-center shadow-sm sm:px-12">
          <ShoppingBag
            size={55}
            className="mx-auto text-green-700 mb-4"
          />

          <h2 className="text-2xl font-bold">
            No orders yet
          </h2>

          <p className="text-gray-500 mt-2">
            Your sustainable shopping journey starts here.
          </p>

          <Link
            to="/shop"
            className="mt-6 inline-flex rounded-xl bg-green-800 px-7 py-3 font-semibold text-white transition hover:bg-green-950"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map(order => {
            const address = order.shipping_address || {};

            return (
              <div
                key={order.id}
                className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-green-100 bg-green-50/80 p-5">
                  <div>
                    <p className="text-sm text-gray-500">
                      Order Number
                    </p>

                    <h3 className="font-bold text-lg">
                      #{order.id}
                    </h3>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500">
                      Order Date
                    </p>

                    <p className="font-medium">
                      {new Date(order.created_at).toLocaleDateString(
                        "en-IN",
                        {
                          day: "numeric",
                          month: "short",
                          year: "numeric"
                        }
                      )}
                    </p>
                  </div>

                  <span
                    className={`px-4 py-2 rounded-full text-sm font-semibold capitalize ${getStatusStyle(order.status)}`}
                  >
                    {order.status}
                  </span>
                </div>

                <div className="p-5">
                  <h4 className="font-bold mb-4">
                    Purchased Products
                  </h4>

                  <div className="space-y-3">
                    {(order.order_items || []).map(item => (
                      <div
                        key={item.id}
                        className="flex justify-between items-center border-b pb-3 gap-3"
                      >
                        <div>
                          <p className="font-medium">
                            {item.product_name}
                          </p>

                          <p className="text-sm text-gray-500">
                            ₹{Number(item.unit_price).toFixed(2)}
                            {" "}× {item.quantity}
                          </p>
                        </div>

                        <p className="font-semibold whitespace-nowrap">
                          ₹{(
                            Number(item.unit_price) * item.quantity
                          ).toFixed(2)}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-5">
                    <h4 className="font-bold mb-2">
                      Shipping Address
                    </h4>

                    <p className="text-sm text-gray-600 leading-6">
                      {address.full_name}
                      <br />
                      {address.address_line}
                      <br />
                      {address.city}, {address.state}
                      {" - "}
                      {address.postal_code}
                      <br />
                      {address.country}
                      <br />
                      Phone: {address.phone}
                    </p>
                  </div>

                  <div className="border-t mt-5 pt-5 flex justify-between items-center">
                    <div className="space-y-1">
                      <p className="font-bold">Order Total</p>
                      {Number(order.subtotal_amount) !== Number(order.total_amount) && (
                        <p className="text-sm text-gray-500">
                          Subtotal ₹{Number(order.subtotal_amount).toFixed(2)}
                        </p>
                      )}
                      {Number(order.discount_amount) > 0 && (
                        <p className="text-sm text-green-700">
                          Includes ₹{Number(order.discount_amount).toFixed(2)} rewards discount
                        </p>
                      )}
                    </div>
                    <span className="text-xl font-bold text-green-800">
                      ₹{Number(order.total_amount).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
    </main>
  );
}
