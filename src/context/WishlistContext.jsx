
import {
  createContext,
  useContext,
  useState,
  useEffect
} from "react";

import { supabase } from "../lib/supabase";
import { useAuth } from "./AuthContext";

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { user, adminStatus } = useAuth();

  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchWishlist = async () => {
    if (!user || adminStatus !== "denied") {
      setWishlist([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    const { data, error } = await supabase
      .from("wishlist_items")
      .select(`
        id,
        product_id,
        products (
          id,
          name,
          description,
          price,
          image_url,
          stock,
          eco_score,
          is_active
        )
      `)
      .eq("user_id", user.id);

    if (error) {
      console.error(error.message);
    } else {
      setWishlist(data || []);
    }

    setLoading(false);
  };

  useEffect(() => {
    let active = true;

    async function loadWishlist() {
      if (!user || adminStatus === "allowed" || adminStatus === "error") {
        if (active) {
          setWishlist([]);
          setLoading(false);
        }
        return;
      }

      if (adminStatus !== "denied") {
        if (active) setLoading(true);
        return;
      }

      setLoading(true);
      const { data, error } = await supabase
        .from("wishlist_items")
        .select(`
          id,
          product_id,
          products (
            id,
            name,
            description,
            price,
            image_url,
            stock,
            eco_score,
            is_active
          )
        `)
        .eq("user_id", user.id);

      if (!active) return;

      if (error) {
        console.error(error.message);
      } else {
        setWishlist(data || []);
      }
      setLoading(false);
    }

    loadWishlist();

    return () => {
      active = false;
    };
  }, [user, adminStatus]);

  const addToWishlist = async (productId) => {
    if (!user) return { error: "Please login first." };
    if (adminStatus !== "denied") {
      return { error: "Only customer accounts can manage a wishlist." };
    }

    const { error } = await supabase
      .from("wishlist_items")
      .insert({
        user_id: user.id,
        product_id: productId
      });

    if (error?.code === "23505") {
      return { error: "Already in wishlist." };
    }

    if (error) return { error: error.message };

    await fetchWishlist();

    return { error: null };
  };

  const removeFromWishlist = async (id) => {
    if (!user) return { error: "Please login first." };
    if (adminStatus !== "denied") {
      return { error: "Only customer accounts can manage a wishlist." };
    }

    const { error } = await supabase
      .from("wishlist_items")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (!error) await fetchWishlist();

    return { error: error?.message || null };
  };

  const isWishlisted = (productId) =>
    wishlist.some(item => item.product_id === productId);

  return (
    <WishlistContext.Provider
      value={{
        wishlist,
        loading,
        addToWishlist,
        removeFromWishlist,
        isWishlisted,
        fetchWishlist
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);

  if (!context) {
    throw new Error("useWishlist must be used inside WishlistProvider");
  }

  return context;
}
