import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Eye, EyeOff, Leaf, LockKeyhole } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function ResetPassword() {
  const { user, loading, updatePassword } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async event => {
    event.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setSaving(true);
    const { error } = await updatePassword(password);
    setSaving(false);

    if (error) {
      setError(error.message);
      return;
    }

    navigate("/admin", { replace: true });
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-green-900" role="status">
        <span className="size-5 animate-spin rounded-full border-2 border-green-200 border-t-green-800" />
        Checking your secure link...
      </div>
    );
  }

  return (
    <main className="relative overflow-hidden bg-[#f3f6ed] px-4 py-10 sm:px-6 sm:py-14">
      <div className="pointer-events-none absolute -right-36 bottom-0 size-96 rounded-full bg-emerald-200/35 blur-3xl" />
      <div className="relative mx-auto grid max-w-5xl overflow-hidden rounded-4xl bg-white shadow-[0_30px_90px_-40px_rgba(15,55,34,0.35)] lg:min-h-140 lg:grid-cols-[0.85fr_1.15fr]">
        <aside className="hidden flex-col justify-between bg-linear-to-br from-green-950 via-green-900 to-emerald-800 p-10 text-white lg:flex">
          <Link to="/" className="inline-flex w-fit items-center gap-3">
            <span className="grid size-12 place-items-center rounded-2xl bg-white/10 text-lime-200 ring-1 ring-white/15">
              <Leaf size={24} />
            </span>
            <span className="text-2xl font-extrabold tracking-tight">EcoCart</span>
          </Link>
          <div className="py-12">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-lime-200">
              Secure account recovery
            </p>
            <h1 className="mt-5 text-4xl font-bold leading-tight">
              Choose a password only you know.
            </h1>
            <p className="mt-5 leading-7 text-green-50/80">
              Password reset links work once and expire. Never share the link or
              your new password with anyone.
            </p>
          </div>
          <p className="text-xs text-green-100/60">Your account stays protected with Supabase Auth.</p>
        </aside>

        <section className="flex items-center px-6 py-10 sm:px-10 lg:px-14">
          <div className="mx-auto w-full max-w-md">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-green-800"
            >
              <ArrowLeft size={16} /> Back to sign in
            </Link>

            {!user ? (
              <>
                <div className="mt-9 grid size-14 place-items-center rounded-2xl bg-amber-50 text-amber-700">
                  <LockKeyhole size={25} />
                </div>
                <h2 className="mt-6 text-3xl font-extrabold tracking-tight text-slate-950">
                  Open your secure email link
                </h2>
                <p className="mt-4 leading-7 text-slate-600">
                  To continue, open the EcoCart invitation or password reset
                  email in this same browser. Then return here to choose your
                  password.
                </p>
                <Link
                  to="/login"
                  className="mt-7 inline-flex items-center gap-2 font-bold text-green-800 hover:underline"
                >
                  Return to sign in <ArrowRight size={16} />
                </Link>
              </>
            ) : (
              <>
                <div className="mt-9 grid size-14 place-items-center rounded-2xl bg-green-50 text-green-800">
                  <LockKeyhole size={25} />
                </div>
                <h2 className="mt-6 text-3xl font-extrabold tracking-tight text-slate-950">
                  Set a new password
                </h2>
                <p className="mt-3 text-sm leading-6 text-slate-600">
                  Use at least 6 characters. You’ll go to the admin dashboard after saving.
                </p>

                <form onSubmit={handleSubmit} className="mt-7 space-y-4">
                  <div>
                    <label htmlFor="new-password" className="mb-2 block text-sm font-semibold text-slate-800">
                      New password
                    </label>
                    <div className="relative">
                      <input
                        id="new-password"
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
                    <label htmlFor="confirm-password" className="mb-2 block text-sm font-semibold text-slate-800">
                      Confirm new password
                    </label>
                    <input
                      id="confirm-password"
                      required
                      minLength={6}
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={event => setConfirmPassword(event.target.value)}
                      placeholder="Enter it again"
                      className="w-full rounded-xl border border-slate-200 px-4 py-3.5 text-slate-900 placeholder:text-slate-400 transition focus:border-green-600 focus:outline-none focus:ring-4 focus:ring-green-100"
                    />
                  </div>

                  {error && (
                    <p className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
                      {error}
                    </p>
                  )}

                  <button
                    disabled={saving}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-green-800 px-5 py-3.5 font-bold text-white shadow-sm transition hover:bg-green-900 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving ? "Saving password..." : "Save password"}
                    {!saving && <ArrowRight size={17} />}
                  </button>
                </form>
              </>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
