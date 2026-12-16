import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Leaf,
  ShieldCheck
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async event => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setLoading(true);
    const { data, error } = await register(name.trim(), email.trim(), password);
    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    if (data.session) {
      navigate("/");
    } else {
      setMessage("Account created. Check your email to confirm your address, then sign in.");
    }
  };

  return (
    <main className="relative overflow-hidden bg-[#f3f6ed] px-4 py-10 sm:px-6 sm:py-14">
      <div className="pointer-events-none absolute -left-32 top-10 size-80 rounded-full bg-lime-200/35 blur-3xl" />
      <div className="pointer-events-none absolute -right-36 bottom-0 size-96 rounded-full bg-emerald-200/35 blur-3xl" />

      <div className="relative mx-auto grid max-w-6xl overflow-hidden rounded-4xl bg-white shadow-[0_30px_90px_-40px_rgba(15,55,34,0.35)] lg:min-h-170 lg:grid-cols-[0.95fr_1.05fr]">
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
              <Leaf size={15} /> Join the greener routine
            </p>
            <h2 className="mt-6 text-4xl font-bold leading-tight xl:text-5xl">
              Better habits, one thoughtful order at a time.
            </h2>
            <p className="mt-5 text-base leading-7 text-green-50/80">
              Keep your wishlist close, follow your orders, and see rewards
              grow as eligible deliveries arrive.
            </p>
            <div className="mt-8 space-y-3">
              {["Save your favorite finds", "Track orders and deliveries", "Earn points on eligible purchases"].map(item => (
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
            Eco Scores are project-defined estimates, not independent certifications.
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
                <Leaf size={23} />
              </div>
              <p className="text-sm font-bold uppercase tracking-[0.16em] text-green-700">
                Your sustainable shopping account
              </p>
              <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
                Create your account
              </h1>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                Create a customer-only account to save favorites, manage orders, and follow your impact. Use an email different from your administrator account.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-8 space-y-4">
              <div>
                <label htmlFor="register-name" className="mb-2 block text-sm font-semibold text-slate-800">
                  Full name
                </label>
                <input
                  id="register-name"
                  required
                  autoComplete="name"
                  value={name}
                  onChange={event => setName(event.target.value)}
                  placeholder="Your name"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3.5 text-slate-900 placeholder:text-slate-400 transition focus:border-green-600 focus:outline-none focus:ring-4 focus:ring-green-100"
                />
              </div>

              <div>
                <label htmlFor="register-email" className="mb-2 block text-sm font-semibold text-slate-800">
                  Email address
                </label>
                <input
                  id="register-email"
                  required
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={event => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3.5 text-slate-900 placeholder:text-slate-400 transition focus:border-green-600 focus:outline-none focus:ring-4 focus:ring-green-100"
                />
              </div>

              <div>
                <label htmlFor="register-password" className="mb-2 block text-sm font-semibold text-slate-800">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="register-password"
                    required
                    minLength={6}
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={password}
                    onChange={event => setPassword(event.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3.5 pr-12 text-slate-900 placeholder:text-slate-400 transition focus:border-green-600 focus:outline-none focus:ring-4 focus:ring-green-100"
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

              <div>
                <label htmlFor="register-confirm-password" className="mb-2 block text-sm font-semibold text-slate-800">
                  Confirm password
                </label>
                <input
                  id="register-confirm-password"
                  required
                  minLength={6}
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={event => setConfirmPassword(event.target.value)}
                  placeholder="Re-enter your password"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3.5 text-slate-900 placeholder:text-slate-400 transition focus:border-green-600 focus:outline-none focus:ring-4 focus:ring-green-100"
                />
              </div>

              {error && (
                <p className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
                  {error}
                </p>
              )}
              {message && (
                <p className="rounded-xl border border-green-100 bg-green-50 px-4 py-3 text-sm text-green-800" role="status">
                  {message}{" "}
                  <Link to="/login" className="font-bold underline">Go to sign in</Link>
                </p>
              )}

              <button
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-green-800 px-5 py-3.5 font-bold text-white shadow-sm transition hover:bg-green-900 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Creating account..." : "Create customer account"}
                {!loading && <ArrowRight size={17} />}
              </button>
            </form>

            <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
              Already registered?{" "}
              <Link to="/login" className="font-bold text-green-800 hover:underline">
                Sign in
              </Link>
              <p className="mt-3 inline-flex items-center justify-center gap-1.5 text-xs text-slate-500">
                <ShieldCheck size={14} /> Administrator access is invite-only.
                <Link to="/admin/login" className="font-bold text-green-800 hover:underline">
                  Admin sign in
                </Link>
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
