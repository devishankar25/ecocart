
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Leaf,
  Heart,
  ShoppingCart,
  Search,
  Truck,
  ShieldCheck,
  Recycle,
  Star,
  LoaderCircle,
  Award,
  BarChart3,
  Calculator,
} from "lucide-react";
import { toast } from "sonner";

import { supabase } from "../lib/supabase";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { useAuth } from "../context/AuthContext";

export default function Home() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");

  const { addToCart } = useCart();
  const { addToWishlist, isWishlisted } = useWishlist();
  const { user, adminStatus } = useAuth();
  const customerActionsAvailable = !user || adminStatus === "denied";

  // Fetch products and categories from Supabase
  useEffect(() => {
    async function fetchHomeData() {
      try {
        const [productsResult, categoriesResult] = await Promise.all([
          supabase
            .from("products")
            .select("*")
            .eq("is_active", true)
            .order("created_at", { ascending: false })
            .limit(8),

          supabase
            .from("categories")
            .select("id, name, description, image_url")
            .order("name", { ascending: true }),
        ]);

        if (productsResult.error) {
          throw productsResult.error;
        }

        if (categoriesResult.error) {
          throw categoriesResult.error;
        }

        setProducts(productsResult.data || []);
        setCategories(categoriesResult.data || []);
      } catch (error) {
        console.error("Homepage loading error:", error);
        toast.error("Unable to load homepage data.");
      } finally {
        setLoading(false);
      }
    }

    fetchHomeData();
  }, []);

  // Find category name using category_id
  const categoriesById = useMemo(() => {
    return Object.fromEntries(
      categories.map((item) => [String(item.id), item.name])
    );
  }, [categories]);

  // Search and category filtering
  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const productName = (product.name || "").toLowerCase();
      const searchTerm = search.trim().toLowerCase();
      const categoryName = (
        categoriesById[String(product.category_id)] ||
        product.category ||
        ""
      ).toLowerCase();

      const matchesSearch =
        [productName, product.description, categoryName]
          .some(value => String(value || "").toLowerCase().includes(searchTerm));

      const matchesCategory =
        category === "All" ||
        String(product.category_id) === category;

      return matchesSearch && matchesCategory;
    });
  }, [products, search, category, categoriesById]);

  async function handleAddToCart(product) {
    const result = await addToCart(product);

    if (result?.error) {
      toast.error(result.error);
    } else {
      toast.success("Product added to cart!");
    }
  }

  async function handleWishlist(product) {
    if (isWishlisted(product.id)) {
      toast.info("Already in your wishlist");
      return;
    }

    const result = await addToWishlist(product.id);

    if (result?.error) {
      toast.error(result.error);
    } else {
      toast.success("Added to wishlist!");
    }
  }

  return (
    <main className="bg-[#f7f8f2] text-slate-800">

      {/* HERO SECTION */}

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">

          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-green-200 bg-white/80 px-4 py-2 text-sm font-bold text-green-900 shadow-sm">
              <Leaf size={16} />
              Sustainable Living Starts Here
            </span>

            <h1 className="mt-6 max-w-2xl text-5xl font-extrabold leading-[1.05] tracking-tight text-green-950 sm:text-6xl lg:text-7xl">
              Shop Green.
              <span className="text-green-700 block">
                Live Clean.
              </span>
              Make an Impact.
            </h1>

            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
              Discover eco-friendly products that make everyday
              living better for you and kinder to our planet.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 rounded-xl bg-green-800 px-6 py-3.5 font-bold text-white shadow-lg shadow-green-950/10 transition hover:-translate-y-0.5 hover:bg-green-950"
              >
                Shop Now <ArrowRight size={18} />
              </Link>

              <a
                href="#categories"
                className="rounded-xl border border-green-200 bg-white px-6 py-3.5 font-bold text-green-900 transition hover:border-green-400 hover:bg-green-50"
              >
                Explore Categories
              </a>
            </div>

            <div className="mt-10 flex flex-wrap gap-x-10 gap-y-4 border-t border-green-900/10 pt-6">
              <div className="max-w-37.5">
                <h3 className="text-2xl font-bold text-green-800">
                  100%
                </h3>
                <p className="text-sm text-gray-500">
                  Eco-conscious shopping
                </p>
              </div>

              <div className="max-w-37.5">
                <h3 className="text-2xl font-bold text-green-800">
                  Better
                </h3>
                <p className="text-sm text-gray-500">
                  Everyday choices
                </p>
              </div>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-4 rounded-5xl bg-linear-to-br from-green-200/50 to-lime-100/20 blur-2xl" />
            <img
              src="https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=1000"
              alt="Sustainable green living"
              className="relative h-90 w-full rounded-4xl object-cover shadow-2xl shadow-green-950/15 sm:h-110 lg:h-130"
            />

            <div className="absolute bottom-5 left-5 right-5 flex items-center gap-3 rounded-2xl border border-white/60 bg-white/95 p-4 shadow-xl backdrop-blur sm:bottom-7 sm:left-7 sm:right-auto sm:min-w-70">
              <div className="rounded-xl bg-green-100 p-3">
                <Leaf className="text-green-700" />
              </div>
              <div>
                <p className="font-bold">Choose Better</p>
                <p className="text-sm text-gray-500">
                  Small steps, big impact
                </p>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* BENEFITS */}

      <section className="border-y border-green-950/5 bg-white py-7">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 sm:px-6 md:grid-cols-4 lg:px-8">

          {[
            {
              icon: Leaf,
              title: "Eco-Friendly",
              desc: "Sustainable products",
            },
            {
              icon: Truck,
              title: "Easy Shopping",
              desc: "Convenient delivery",
            },
            {
              icon: ShieldCheck,
              title: "Secure Shopping",
              desc: "Protected accounts",
            },
            {
              icon: Recycle,
              title: "Go Green",
              desc: "Reduce everyday waste",
            },
          ].map((item) => (
            <div key={item.title} className="flex items-center gap-3">
              <div className="rounded-xl bg-green-50 p-3">
                <item.icon className="text-green-700" size={23} />
              </div>

              <div>
                <h3 className="font-bold text-sm md:text-base">
                  {item.title}
                </h3>
                <p className="text-slate-500 text-xs md:text-sm">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}

        </div>
      </section>

      {/* CATEGORIES */}

      <section id="categories" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">

        <div className="mb-10 text-center">
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-green-700">
            EXPLORE OUR COLLECTION
          </p>

          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-green-950 md:text-4xl">
            Shop by Category
          </h2>

          <p className="mt-3 text-slate-600">
            Discover sustainable alternatives for everyday needs.
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-2.5">
          <button
            onClick={() => {
              setCategory("All");
              document.getElementById("products")?.scrollIntoView({
                behavior: "smooth",
              });
            }}
            aria-pressed={category === "All"}
            className={`rounded-full border px-5 py-2.5 text-sm font-bold transition ${
              category === "All"
                ? "border-green-800 bg-green-800 text-white shadow-sm"
                : "border-slate-200 bg-white text-slate-700 hover:border-green-200 hover:bg-green-50"
            }`}
          >
            All
          </button>

          {categories.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setCategory(String(item.id));
                document.getElementById("products")?.scrollIntoView({
                  behavior: "smooth",
                });
              }}
              aria-pressed={category === String(item.id)}
              className={`rounded-full border px-5 py-2.5 text-sm font-bold transition ${
                category === String(item.id)
                  ? "border-green-800 bg-green-800 text-white shadow-sm"
                  : "border-slate-200 bg-white text-slate-700 hover:border-green-200 hover:bg-green-50"
              }`}
            >
              {item.name}
            </button>
          ))}
        </div>

      </section>

      {/* FEATURED PRODUCTS */}

      <section id="products" className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">

        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">

          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-green-700">
              HANDPICKED FOR YOU
            </p>

            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-green-950">
              Featured Products
            </h2>
          </div>

          <Link
            to="/shop"
            className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-bold text-green-800 transition hover:bg-green-50"
          >
            View All Products <ArrowRight size={18} />
          </Link>

        </div>

        <div className="relative mb-8 max-w-lg">
          <Search
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            size={20}
          />

          <input
            type="text"
            placeholder="Search sustainable products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search featured products by name, description, or category"
            className="w-full rounded-xl border border-slate-200 bg-white py-3.5 pl-12 pr-4 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-green-600 focus:ring-4 focus:ring-green-100"
          />
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <LoaderCircle
              className="animate-spin text-green-700"
              size={35}
            />
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-20">
            <Leaf size={45} className="mx-auto text-green-600" />

            <h3 className="text-xl font-bold mt-4">
              No products found
            </h3>

            <p className="text-gray-500 mt-2">
              Try another search or category.
            </p>

            <button
              onClick={() => {
                setSearch("");
                setCategory("All");
              }}
              className="mt-5 text-green-700 font-semibold hover:underline"
            >
              Clear Search and Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">

            {filteredProducts.map((product) => (
              <article
                key={product.id}
                className="group overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="relative aspect-4/3 overflow-hidden bg-green-50">

                  <Link to={`/product/${product.id}`}>
                    <img
                      src={
                        product.image_url ||
                        "/product-placeholder.svg"
                      }
                      alt={product.name}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      onError={(event) => {
                        event.currentTarget.onerror = null;
                        event.currentTarget.src = "/product-placeholder.svg";
                      }}
                    />
                  </Link>

                  <span className="absolute left-3 top-3 rounded-full border border-white/50 bg-white/95 px-3 py-1 text-xs font-bold text-green-900 shadow-sm">
                    Eco Score: {product.eco_score ?? "N/A"}
                  </span>

                  {customerActionsAvailable && (
                    <button
                      onClick={() => handleWishlist(product)}
                      className="absolute right-3 top-3 grid size-10 place-items-center rounded-full bg-white/95 text-slate-600 shadow-md transition hover:scale-105 hover:text-red-600"
                      aria-label="Add to wishlist"
                    >
                      <Heart
                        size={19}
                        fill={
                          isWishlisted(product.id)
                            ? "currentColor"
                            : "none"
                        }
                        className={
                          isWishlisted(product.id)
                            ? "text-red-500"
                            : ""
                        }
                      />
                    </button>
                  )}

                </div>

                <div className="p-5">

                  <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-green-700">
                    {categoriesById[String(product.category_id)] ||
                      "Eco Product"}
                  </p>

                  <Link to={`/product/${product.id}`}>
                    <h3 className="mt-2 min-h-14 text-lg font-bold leading-6 text-slate-900 transition group-hover:text-green-800">
                      {product.name}
                    </h3>
                  </Link>

                  <div className="mt-2 flex items-center gap-1 text-amber-500">
                    <Star size={15} fill="currentColor" />
                    <span className="text-xs text-slate-500">
                      Sustainable choice
                    </span>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3">
                    <span className="text-xl font-extrabold text-green-950">
                      ₹{Number(product.price).toFixed(2)}
                    </span>

                    <button
                      disabled={product.stock < 1 || !customerActionsAvailable}
                      onClick={() => handleAddToCart(product)}
                      className="grid size-11 place-items-center rounded-xl bg-green-800 text-white transition hover:bg-green-950 disabled:cursor-not-allowed disabled:bg-slate-300"
                      aria-label={customerActionsAvailable ? "Add to cart" : "Customer account required to shop"}
                      title={customerActionsAvailable ? "Add to cart" : "Customer account required to shop"}
                    >
                      <ShoppingCart size={19} />
                    </button>
                  </div>

                  {product.stock < 1 && (
                    <p className="mt-2 text-sm text-red-600">
                      Out of stock
                    </p>
                  )}

                </div>
              </article>
            ))}

          </div>
        )}

      </section>

      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="mb-9 max-w-2xl">
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-green-700">
            Clear logic. Conscious choices.
          </p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-green-950 md:text-4xl">
            How EcoCart works
          </h2>
          <p className="mt-3 leading-7 text-slate-600">
            The core project algorithms are transparent and easy to explain,
            from your cart total to the store’s sustainability insights.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[
            {
              icon: ShoppingCart,
              title: "Shopping cart",
              text: "Database-serialized updates merge repeated items, validate current stock, and calculate the subtotal as Σ(price × quantity). Checkout checks inventory again before creating an order."
            },
            {
              icon: Search,
              title: "Product search",
              text: "A trimmed, case-insensitive keyword is matched against product names, descriptions, and category names. The selected category is applied too, with a clear no-results state."
            },
            {
              icon: Calculator,
              title: "Project Eco Score",
              text: "Score = material × 0.40 + packaging × 0.30 + durability × 0.30. Each input is rated from 0 to 100; this is not an independent certification."
            },
            {
              icon: Award,
              title: "Green rewards",
              text: "Delivered orders earn 1 point per ₹100 of net spend. Ten points equal ₹1 at checkout, with a 50% subtotal cap; database uniqueness prevents duplicate credits."
            },
            {
              icon: BarChart3,
              title: "Sales analytics",
              text: "Delivered orders count as completed sales. The admin dashboard totals net revenue, counts completed orders, groups the last six months by UTC order month, and ranks products by units sold."
            }
          ].map(({ icon: Icon, title, text }, index) => (
            <article key={title} className="rounded-2xl border border-green-950/5 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg">
              <div className="flex items-center justify-between">
                <span className="grid size-11 place-items-center rounded-xl bg-green-50 text-green-800">
                  <Icon size={21} />
                </span>
                <span className="text-xs font-extrabold tracking-[0.16em] text-green-700/60">
                  0{index + 1}
                </span>
              </div>
              <h3 className="mt-5 text-lg font-bold text-green-950">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* SUSTAINABILITY BANNER */}

      <section className="bg-linear-to-br from-green-950 via-green-900 to-emerald-800 py-16 text-white">
        <div className="mx-auto max-w-7xl px-5 text-center">

          <Leaf size={40} className="mx-auto mb-5 text-green-300" />

          <h2 className="text-3xl md:text-4xl font-bold">
            Make Every Purchase Count
          </h2>

          <p className="text-green-100 max-w-2xl mx-auto mt-4 leading-relaxed">
            Your everyday shopping choices can help create a
            cleaner and greener future. Choose reusable,
            sustainable and responsible products.
          </p>

          <Link
            to="/shop"
            className="inline-flex items-center gap-2 mt-8 bg-white text-green-900 px-8 py-3 rounded-xl font-bold hover:bg-green-100 transition"
          >
            Start Shopping <ArrowRight size={18} />
          </Link>

        </div>
      </section>

    </main>
  );
}
