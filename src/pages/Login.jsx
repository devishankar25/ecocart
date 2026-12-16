import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Leaf,
  LockKeyhole,
  ShieldCheck
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { checkAdminAccess } from "../lib/auth";

export default function Login({ adminOnly = false }) {
  const { login, logout, sendPasswordReset } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handlePasswordReset = async () => {
    setError("");
    setNotice("");

    if (!email.trim()) {
      setError("Enter your email address first.");
      return;
    }

    setResetLoading(true);
    const { error } = await sendPasswordReset(email.trim());
    setResetLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    setNotice(
      "If an account exists for this email, a password reset link has been sent."
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);

    const { error: loginError } = await login(email.trim(), password);

    if (loginError) {
      setLoading(false);
      setError(loginError.message);
      return;
    }

    if (adminOnly) {
      try {
        const allowed = await checkAdminAccess();
        if (!allowed) {
          const { error: logoutError } = await logout();
          setLoading(false);
          setError(logoutError
            ? `This account does not have administrator access. Sign out failed: ${logoutError.message}`
            : "This customer account cannot access the administrator workspace.");
          return;
        }
      } catch (roleError) {
        const { error: logoutError } = await logout();
        setLoading(false);
        setError(logoutError
          ? `${roleError.message || "We couldn't verify administrator access."} Sign out failed: ${logoutError.message}`
          : roleError.message || "We couldn't verify administrator access.");
        return;
      }

      setLoading(false);
      navigate("/admin", { replace: true });
      return;
    }

    try {
      const isAdmin = await checkAdminAccess();
      if (isAdmin) {
        const { error: logoutError } = await logout();
        setLoading(false);
        setError(logoutError
          ? `This is an administrator account. Use Admin sign in instead. Sign out failed: ${logoutError.message}`
          : "This is an administrator account. Use Admin sign in instead. Customer accounts must be registered separately.");
        return;
      }
    } catch (roleError) {
      const { error: logoutError } = await logout();
      setLoading(false);
      setError(logoutError
        ? `${roleError.message || "We couldn't verify account access."} Sign out failed: ${logoutError.message}`
        : roleError.message || "We couldn't verify account access.");
      return;
    }

    setLoading(false);
    navigate(location.state?.from?.pathname || "/", { replace: true });
  };

  const adminPanel = adminOnly;
  const heading = adminPanel ? "Admin sign in" : "Welcome back";

  return (
    <main className="relative overflow-hidden bg-[#f3f6ed] px-4 py-10 sm:px-6 sm:py-14">
      <div className="pointer-events-none absolute -left-32 top-10 size-80 rounded-full bg-lime-200/35 blur-3xl" />
      <div className="pointer-events-none absolute -right-36 bottom-0 size-96 rounded-full bg-emerald-200/35 blur-3xl" />

      <div className="relative mx-auto grid max-w-6xl overflow-hidden rounded-4xl bg-white shadow-[0_30px_90px_-40px_rgba(15,55,34,0.35)] lg:min-h-160 lg:grid-cols-[0.95fr_1.05fr]">
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-linear-to-br from-green-950 via-green-900 to-emerald-800 p-10 text-white lg:flex xl:p-14">
          <div className="pointer-events-none absolute -right-20 -top-20 size-72 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -bottom-28 -left-24 size-80 rounded-full border border-white/10" />

          <Link to="/" className="relative inline-flex w-fit items-center gap-3">
            <span className="grid size-12 place-items-center rounded-2xl bg-white/10 text-lime-200 ring-1 ring-white/15">
              <Leaf size={25} />
            </span>
            <span className="text-2xl font-extrabold tracking-tight">EcoCart</span>
          </Link>

          <div className="relative max-w-md py-12">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-lime-100">
              {adminPanel ? <ShieldCheck size={15} /> : <Leaf size={15} />}
              {adminPanel ? "Store management" : "Better choices, every day"}
            </p>
            <h2 className="mt-6 text-4xl font-bold leading-tight xl:text-5xl">
              {adminPanel
                ? "Your store, thoughtfully managed."
                : "A little greener starts with you."}
            </h2>
            <p className="mt-5 text-base leading-7 text-green-50/80">
              {adminPanel
                ? "Sign in with your authorized EcoCart account to manage products, orders, customers, and store insights."
                : "Discover reusable essentials, track your impact, and earn rewards for the sustainable choices you make."}
            </p>
            <div className="mt-8 space-y-3">
              {(adminPanel
                ? ["Role-verified access", "Inventory and order tools", "Sales insights in one place"]
                : ["Curated sustainable products", "Secure account and checkout", "Rewards after eligible deliveries"]
              ).map(item => (
                <div key={item} className="flex items-center gap-3 text-sm text-green-50/90">
                  <span className="grid size-6 place-items-center rounded-full bg-lime-300/15 text-lime-200">
                    <Leaf size={13} />
                  </span>
                  {item}
                </div>
              ))}
            </div>
          </div>

          <p className="relative text-xs text-green-100/60">
            {adminPanel
              ? "Administrator access is invite-only; customer accounts cannot self-promote."
              : "Small steps. Meaningful impact."}
          </p>
        </aside>

        <section className="flex items-center justify-center px-6 py-10 sm:px-10 lg:px-12 xl:px-16">
          <div className="w-full max-w-md">
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-green-800"
            >
              <ArrowLeft size={16} /> Back to shop
            </Link>

            <div className="mt-8">
              <div className="mb-5 grid size-12 place-items-center rounded-2xl bg-green-50 text-green-800 lg:hidden">
                {adminPanel ? <ShieldCheck size={23} /> : <Leaf size={23} />}
              </div>
              <p className="text-sm font-bold uppercase tracking-[0.16em] text-green-700">
                {adminPanel ? "EcoCart administrator" : "Your EcoCart account"}
              </p>
              <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
                {heading}
              </h1>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                {adminPanel
                  ? "Use the email and password for your authorized admin account."
                  : "Sign in to manage your orders, wishlist, and green rewards."}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              <div>
                <label htmlFor="login-email" className="mb-2 block text-sm font-semibold text-slate-800">
                  Email address
                </label>
                <input
                  id="login-email"
                  required
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={event => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-slate-900 placeholder:text-slate-400 transition focus:border-green-600 focus:outline-none focus:ring-4 focus:ring-green-100"
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <label htmlFor="login-password" className="text-sm font-semibold text-slate-800">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={handlePasswordReset}
                    disabled={resetLoading}
                    className="text-xs font-bold text-green-800 hover:text-green-950 disabled:opacity-50"
                  >
                    {resetLoading ? "Sending link..." : "Forgot password?"}
                  </button>
                </div>
                <div className="relative">
                  <LockKeyhole size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="login-password"
                    required
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={event => setPassword(event.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-slate-200 bg-white py-3.5 pl-11 pr-12 text-slate-900 placeholder:text-slate-400 transition focus:border-green-600 focus:outline-none focus:ring-4 focus:ring-green-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(value => !value)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              {error && (
                <p className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
                  {error}
                </p>
              )}
              {notice && (
                <p className="rounded-xl border border-green-100 bg-green-50 px-4 py-3 text-sm text-green-800" role="status">
                  {notice}
                </p>
              )}

              <button
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-green-800 px-5 py-3.5 font-bold text-white shadow-sm transition hover:bg-green-900 focus-visible:outline-offset-4 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading
                  ? "Verifying access..."
                  : adminPanel ? "Sign in to admin" : "Sign in"}
                {!loading && <ArrowRight size={17} />}
              </button>
            </form>

            <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
              {adminPanel ? (
                <>
                  Need a customer account?{" "}
                  <Link to="/register" className="font-bold text-green-800 hover:underline">
                    Create one
                  </Link>
                  <p className="mt-3">
                    Admin access is invite-only.{" "}
                    <Link to="/admin/register" className="font-bold text-green-800 hover:underline">
                      Admin registration information
                    </Link>
                  </p>
                </>
              ) : (
                <>
                  New to EcoCart?{" "}
                  <Link to="/register" className="font-bold text-green-800 hover:underline">
                    Create an account
                  </Link>
                  <p className="mt-3">
                    Store administrator?{" "}
                    <Link to="/admin/login" className="font-bold text-green-800 hover:underline">
                      Go to admin sign in
                    </Link>
                  </p>
                </>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
