
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ShoppingCart, Heart, ArrowLeft, Leaf } from "lucide-react";

import { supabase } from "../lib/supabase";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { useAuth } from "../context/AuthContext";

export default function ProductDetails() {
  const { id } = useParams();

  const { addToCart } = useCart();
  const { addToWishlist, isWishlisted } = useWishlist();
  const { user, adminStatus } = useAuth();
  const customerActionsAvailable = !user || adminStatus === "denied";

  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewRating, setReviewRating] = useState("5");
  const [reviewComment, setReviewComment] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadProduct() {
      setLoading(true);
      setProduct(null);
      setReviews([]);
      setReviewError("");

      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("id", id)
        .eq("is_active", true)
        .maybeSingle();

      if (cancelled) return;

      if (error || !data) {
        setProduct(null);
        setLoading(false);
        return;
      }

      setProduct(data);

      const { data: reviewData, error: reviewLoadError } = await supabase
        .from("reviews")
        .select("*")
        .eq("product_id", id)
        .order("created_at", { ascending: false });

      if (!cancelled) {
        setReviews(reviewData || []);
        if (reviewLoadError) {
          setReviewError(reviewLoadError.message);
        }
        setLoading(false);
      }
    }

    loadProduct();

    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleAddToCart = async () => {
    setMessage("");

    const result = await addToCart(product, quantity);

    setMessage(
      result.error || "Product added to cart successfully!"
    );
  };

  const handleWishlist = async () => {
    if (!user) {
      setMessage("Please login to use your wishlist.");
      return;
    }

    const result = await addToWishlist(product.id);

    setMessage(
      result.error || "Added to your wishlist!"
    );
  };

  const handleReviewSubmit = async (event) => {
    event.preventDefault();
    setReviewError("");
    setReviewSubmitting(true);

    try {
      const { data, error } = await supabase
        .from("reviews")
        .insert({
          product_id: product.id,
          user_id: user.id,
          rating: Number(reviewRating),
          comment: reviewComment.trim()
        })
        .select("*")
        .single();

      if (error) throw error;

      setReviews(current => [data, ...current]);
      setReviewComment("");
      setMessage("Thanks for sharing your verified-purchase review.");
    } catch (error) {
      console.error("Review submission error:", error);
      setReviewError(error.message || "Unable to submit your review.");
    } finally {
      setReviewSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center text-green-800">
        Loading product...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="py-24 text-center">
        <h2 className="text-2xl font-bold">Product not found</h2>
        <Link to="/shop" className="text-green-700 underline mt-4 inline-block">
          Return to Shop
        </Link>
      </div>
    );
  }

  const averageRating = reviews.length
    ? (
        reviews.reduce((sum, review) => sum + review.rating, 0) /
        reviews.length
      ).toFixed(1)
    : null;

  return (
    <main className="min-h-[60vh] bg-[#f7f8f2] px-4 py-10 sm:py-14">
    <div className="mx-auto max-w-7xl">
      <Link
        to="/shop"
        className="flex items-center gap-2 text-green-700 mb-8"
      >
        <ArrowLeft size={18} />
        Back to Shop
      </Link>

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
        <div className="overflow-hidden rounded-3xl border border-green-100 bg-white shadow-sm">
          <img
            src={product.image_url || "/product-placeholder.svg"}
            alt={product.name}
            className="aspect-4/3 w-full object-cover lg:aspect-auto lg:min-h-130"
            onError={event => {
              event.currentTarget.onerror = null;
              event.currentTarget.src = "/product-placeholder.svg";
            }}
          />
        </div>

        <div className="flex flex-col justify-center">
          <div className="flex items-center gap-2 text-green-700 mb-3">
            <Leaf size={20} />
            Sustainable Product
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight text-green-950">
            {product.name}
          </h1>

          <p className="text-gray-600 mt-5 leading-7">
            {product.description || "A sustainable choice for everyday living."}
          </p>

          <p className="text-3xl font-bold text-green-800 mt-6">
            ₹{Number(product.price).toFixed(2)}
          </p>

          <div className="mt-6 rounded-2xl border border-green-100 bg-white p-5 shadow-sm">
            <div className="flex justify-between mb-2">
              <span className="font-bold text-green-950">Eco Score</span>
              <span className="font-bold text-green-800">
                {product.eco_score ?? 0}/100
              </span>
            </div>

            <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-green-600 rounded-full"
                style={{
                  width: `${Math.min(100, Math.max(0, product.eco_score ?? 0))}%`
                }}
              />
            </div>

            <p className="text-xs text-gray-500 mt-2">
              EcoCart's project-defined sustainability score.
            </p>
          </div>

          <p className="mt-5 text-sm">
            {product.stock > 0
              ? `${product.stock} items available`
              : "Currently out of stock"}
          </p>

          <div className="flex gap-3 mt-6">
            <input
              type="number"
              min="1"
              max={product.stock}
              value={quantity}
              onChange={e =>
                setQuantity(
                  Math.min(
                    product.stock,
                    Math.max(1, Number(e.target.value) || 1)
                  )
                )
              }
              className="w-20 border rounded-lg p-3"
              disabled={product.stock < 1}
            />

            <button
              onClick={handleAddToCart}
              disabled={product.stock < 1 || !customerActionsAvailable}
              className="flex-1 flex items-center justify-center gap-2 bg-green-700 text-white rounded-lg p-3 hover:bg-green-800 disabled:opacity-50"
            >
              <ShoppingCart size={20} />
              {customerActionsAvailable ? "Add to Cart" : "Customer account required"}
            </button>

            {customerActionsAvailable && (
              <button
                onClick={handleWishlist}
                className="border border-green-700 text-green-700 p-3 rounded-lg"
                aria-label="Add to wishlist"
              >
                <Heart
                  fill={isWishlisted(product.id) ? "currentColor" : "none"}
                />
              </button>
            )}
          </div>

          {message && (
            <p className="mt-4 text-sm text-green-700">
              {message}
            </p>
          )}

          <div className="mt-8 border-t pt-6">
            <h3 className="font-bold text-xl">
              Customer Reviews
            </h3>

            {averageRating && (
              <p className="mt-2 text-green-700">
                ★ {averageRating}/5 ({reviews.length} reviews)
              </p>
            )}

            {reviews.length === 0 ? (
              <p className="text-gray-500 mt-3">
                No reviews yet.
              </p>
            ) : (
              reviews.map(review => (
                <div key={review.id} className="border-b py-4">
                  <p className="text-yellow-600">
                    {"★".repeat(review.rating)}
                    {"☆".repeat(5 - review.rating)}
                  </p>
                  <p className="text-gray-600 mt-1">
                    {review.comment}
                  </p>
                </div>
              ))
            )}

            {reviewError && (
              <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {reviewError}
              </p>
            )}

            {user && adminStatus === "denied" && !reviews.some(review => review.user_id === user.id) && (
              <form onSubmit={handleReviewSubmit} className="mt-6 space-y-3 rounded-xl bg-gray-50 p-4">
                <h4 className="font-semibold text-gray-900">Review this product</h4>
                <p className="text-sm text-gray-500">
                  Reviews are available after a delivered purchase.
                </p>
                <label className="block text-sm font-medium text-gray-700">
                  Rating
                  <select
                    value={reviewRating}
                    onChange={event => setReviewRating(event.target.value)}
                    className="mt-1 block rounded-lg border bg-white px-3 py-2"
                  >
                    <option value="5">5 — Excellent</option>
                    <option value="4">4 — Good</option>
                    <option value="3">3 — Okay</option>
                    <option value="2">2 — Poor</option>
                    <option value="1">1 — Very poor</option>
                  </select>
                </label>
                <label className="block text-sm font-medium text-gray-700">
                  Comment
                  <textarea
                    value={reviewComment}
                    onChange={event => setReviewComment(event.target.value)}
                    maxLength={1000}
                    rows={3}
                    className="mt-1 block w-full rounded-lg border bg-white px-3 py-2"
                  />
                </label>
                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="rounded-lg bg-green-700 px-5 py-2.5 font-semibold text-white hover:bg-green-800 disabled:opacity-50"
                >
                  {reviewSubmitting ? "Submitting..." : "Submit review"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
    </main>
  );
}
