
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef
} from "react";

import { supabase } from "../lib/supabase";
import { useAuth } from "./AuthContext";

const CartContext = createContext(null);

async function loadCartItems(userId) {
  return supabase
    .from("cart_items")
    .select(`
      id,
      product_id,
      quantity,
      products (
        id,
        name,
        price,
        image_url,
        stock,
        eco_score,
        is_active
      )
    `)
    .eq("user_id", userId);
}

export function CartProvider({ children }) {
  const { user, adminStatus } = useAuth();

  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(false);
  const requestId = useRef(0);

  const fetchCart = useCallback(async () => {
    const currentRequestId = ++requestId.current;

    if (!user || adminStatus !== "denied") {
      setCart([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await loadCartItems(user.id);

      if (currentRequestId !== requestId.current) return;

      if (error) {
        console.error("Cart loading error:", error.message);
      } else {
        setCart((data || []).filter(item => item.products?.is_active));
      }
    } finally {
      if (currentRequestId === requestId.current) {
        setLoading(false);
      }
    }
  }, [user, adminStatus]);

  useEffect(() => {
    const currentRequestId = ++requestId.current;
    let active = true;

    async function loadInitialCart() {
      if (!user || adminStatus !== "denied") {
        setCart([]);
        setLoading(Boolean(user) && adminStatus === "loading");
        return;
      }

      setLoading(true);
      try {
        const { data, error } = await loadCartItems(user.id);
        if (!active || currentRequestId !== requestId.current) return;

        if (error) {
          console.error("Cart loading error:", error.message);
        } else {
          setCart((data || []).filter(item => item.products?.is_active));
        }
      } finally {
        if (active && currentRequestId === requestId.current) {
          setLoading(false);
        }
      }
    }

    loadInitialCart();
    return () => {
      active = false;
      requestId.current += 1;
    };
  }, [user, adminStatus]);

  const addToCart = async (product, quantity = 1) => {
    if (!user) return { error: "Please login first." };
    if (adminStatus !== "denied") {
      return {
        error: adminStatus === "allowed"
          ? "Administrator accounts use a separate workspace. Sign in with a customer account to shop."
          : "Customer access is still being verified. Please try again."
      };
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      return { error: "Invalid quantity." };
    }

    if (!product?.is_active || product.stock < 1) {
      return { error: "Product unavailable." };
    }

    const { error } = await supabase.rpc("add_cart_item", {
      p_product_id: product.id,
      p_quantity: quantity
    });

    if (error) return { error: error.message };

    await fetchCart();

    return { error: null };
  };

  const removeFromCart = async (id) => {
    if (!user) return { error: "Please login first." };
    if (adminStatus !== "denied") {
      return { error: "Only customer accounts can manage a shopping cart." };
    }

    const item = cart.find(item => item.id === id);
    if (!item) return { error: "Cart item not found." };

    const { error } = await supabase.rpc("remove_cart_item", {
      p_product_id: item.product_id
    });

    if (!error) await fetchCart();

    return { error: error?.message || null };
  };

  const updateQuantity = async (id, quantity) => {
    if (!user) return { error: "Please login first." };
    if (adminStatus !== "denied") {
      return { error: "Only customer accounts can manage a shopping cart." };
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      return { error: "Invalid quantity." };
    }

    const item = cart.find(item => item.id === id);

    if (!item) return { error: "Cart item not found." };

    const { error } = await supabase.rpc("set_cart_item_quantity", {
      p_product_id: item.product_id,
      p_quantity: quantity
    });

    if (!error) await fetchCart();

    return { error: error?.message || null };
  };

  const total = cart.reduce(
    (sum, item) =>
      sum + Math.round(Number(item.products?.price || 0) * 100) * item.quantity,
    0
  ) / 100;

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        total,
        addToCart,
        removeFromCart,
        updateQuantity,
        fetchCart
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }

  return context;
}
