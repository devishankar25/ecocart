import { lazy, Suspense, useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Link,
  useLocation
} from "react-router-dom";

import { AuthProvider, useAuth } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { WishlistProvider } from "./context/WishlistContext";

import MainLayout from "./layouts/MainLayout";

const Home = lazy(() => import("./pages/Home"));
const Shop = lazy(() => import("./pages/Shop"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const AdminRegister = lazy(() => import("./pages/AdminRegister"));
const Cart = lazy(() => import("./pages/Cart"));
const ProductDetails = lazy(() => import("./pages/ProductDetails"));
const Wishlist = lazy(() => import("./pages/Wishlist"));
const Checkout = lazy(() => import("./pages/Checkout"));
const Orders = lazy(() => import("./pages/Orders"));
const Profile = lazy(() => import("./pages/Profile"));
const GreenImpact = lazy(() => import("./pages/GreenImpact"));
const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const Admin = lazy(() => import("./pages/Admin"));

function CustomerRoute({ children }) {
  const { user, loading, adminStatus } = useAuth();
  const location = useLocation();

  if (loading || (user && adminStatus === "loading")) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center p-10 text-center text-green-900" role="status">
        Verifying customer access...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (adminStatus === "allowed") {
    return <Navigate to="/admin" replace />;
  }

  if (adminStatus === "error") {
    return (
      <main className="flex min-h-[55vh] items-center justify-center bg-[#f7f8f2] px-4 py-12">
        <div className="max-w-lg rounded-3xl border border-red-100 bg-white p-8 text-center shadow-sm" role="alert">
          <h1 className="text-2xl font-extrabold text-slate-950">Account access could not be verified</h1>
          <p className="mt-3 leading-6 text-slate-600">
            Please try again. Customer and administrator accounts use separate workspaces.
          </p>
          <Link to="/" className="mt-6 inline-flex rounded-xl bg-green-800 px-5 py-3 font-semibold text-white hover:bg-green-950">
            Return to EcoCart
          </Link>
        </div>
      </main>
    );
  }

  return children;
}

function AdminRoute({ children }) {
  const { user, loading, adminStatus } = useAuth();
  const location = useLocation();

  if (loading || (user && adminStatus === "loading")) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center bg-[#f7f8f2] p-10 text-center text-green-900" role="status">
        <div>
          <div className="mx-auto mb-4 size-8 animate-spin rounded-full border-2 border-green-200 border-t-green-800" />
          Verifying administrator access...
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" replace state={{ from: location }} />;
  }

  if (adminStatus === "error") {
    return (
      <main className="flex min-h-[55vh] items-center justify-center bg-[#f7f8f2] px-4 py-12">
        <div className="max-w-lg rounded-3xl border border-red-100 bg-white p-8 text-center shadow-sm" role="alert">
          <h1 className="text-2xl font-extrabold text-slate-950">
            Admin access could not be verified
          </h1>
          <p className="mt-3 leading-6 text-slate-600">
            The permission check failed. Check your connection and try again. If this keeps happening, verify the EcoCart database setup.
          </p>
          <Link to="/admin/login" className="mt-6 inline-flex rounded-xl bg-green-800 px-5 py-3 font-semibold text-white hover:bg-green-950">
            Return to admin sign in
          </Link>
        </div>
      </main>
    );
  }

  return adminStatus === "allowed"
    ? children
    : (
      <main className="flex min-h-[55vh] items-center justify-center bg-[#f7f8f2] px-4 py-12">
        <div className="max-w-lg rounded-3xl border border-slate-100 bg-white p-8 text-center shadow-sm" role="alert">
          <h1 className="text-2xl font-extrabold text-slate-950">Admin access required</h1>
          <p className="mt-3 leading-6 text-slate-600">
            This account is not assigned the EcoCart administrator role. Customer accounts cannot register themselves as admins.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/shop" className="rounded-xl border border-slate-200 px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50">
              Continue shopping
            </Link>
            <Link to="/admin/login" className="rounded-xl bg-green-800 px-5 py-3 font-semibold text-white hover:bg-green-950">
              Admin sign in
            </Link>
          </div>
        </div>
      </main>
    );
}

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView();
      return;
    }
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [pathname, hash]);

  return null;
}

function NotFound() {
  return (
    <main className="flex min-h-[55vh] flex-col items-center justify-center px-4 text-center">
      <h1 className="text-6xl font-bold text-green-800">404</h1>
      <p className="mt-4">Page not found.</p>
      <Link to="/" className="mt-5 text-green-700 underline">
        Return Home
      </Link>
    </main>
  );
}

function AppRoutes() {
  return (
    <CartProvider>
      <WishlistProvider>
        <Suspense
          fallback={
            <div className="p-10 text-center text-green-800" role="status">
              Loading EcoCart...
            </div>
          }
        >
          <Routes>
            <Route element={<MainLayout />}>
              <Route path="/" element={<Home />} />

              <Route path="/shop" element={<Shop />} />
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />

              <Route
                path="/product/:id"
                element={<ProductDetails />}
              />

              <Route path="/login" element={<Login />} />

              <Route path="/register" element={<Register />} />

              <Route path="/admin/login" element={<Login adminOnly />} />

              <Route path="/admin/register" element={<AdminRegister />} />

              <Route
                path="/reset-password"
                element={<ResetPassword />}
              />

              <Route
                path="/cart"
                element={
                  <CustomerRoute>
                    <Cart />
                  </CustomerRoute>
                }
              />

              <Route
                path="/wishlist"
                element={
                  <CustomerRoute>
                    <Wishlist />
                  </CustomerRoute>
                }
              />

              <Route
                path="/checkout"
                element={
                  <CustomerRoute>
                    <Checkout />
                  </CustomerRoute>
                }
              />

              <Route
                path="/orders"
                element={
                  <CustomerRoute>
                    <Orders />
                  </CustomerRoute>
                }
              />

              <Route
                path="/profile"
                element={
                  <CustomerRoute>
                    <Profile />
                  </CustomerRoute>
                }
              />

              <Route
                path="/impact"
                element={
                  <CustomerRoute>
                    <GreenImpact />
                  </CustomerRoute>
                }
              />

              <Route
                path="/admin"
                element={
                  <AdminRoute>
                    <Admin />
                  </AdminRoute>
                }
              />

              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </Suspense>
      </WishlistProvider>
    </CartProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}