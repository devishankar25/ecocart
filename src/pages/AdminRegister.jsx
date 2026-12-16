import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, LockKeyhole, ShieldCheck } from "lucide-react";

export default function AdminRegister() {
  return (
    <main className="relative overflow-hidden bg-[#f3f6ed] px-4 py-10 sm:px-6 sm:py-14">
      <div className="pointer-events-none absolute -left-32 top-10 size-80 rounded-full bg-lime-200/35 blur-3xl" />
      <div className="relative mx-auto grid max-w-5xl overflow-hidden rounded-4xl bg-white shadow-[0_30px_90px_-40px_rgba(15,55,34,0.35)] lg:min-h-140 lg:grid-cols-[0.9fr_1.1fr]">
        <aside className="flex flex-col justify-between bg-linear-to-br from-green-950 via-green-900 to-emerald-800 p-8 text-white sm:p-12">
          <Link to="/" className="inline-flex w-fit items-center gap-3">
            <span className="grid size-12 place-items-center rounded-2xl bg-white/10 text-lime-200 ring-1 ring-white/15">
              <ShieldCheck size={24} />
            </span>
            <span className="text-2xl font-extrabold tracking-tight">EcoCart</span>
          </Link>
          <div className="py-12">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-lime-200">
              Protected workspace
            </p>
            <h1 className="mt-5 text-3xl font-bold leading-tight sm:text-4xl">
              Admin accounts are carefully controlled.
            </h1>
            <p className="mt-5 leading-7 text-green-50/80">
              Store management access is granted by an authorized project owner.
              Public self-registration cannot create an administrator.
            </p>
          </div>
          <p className="text-xs text-green-100/60">Secure access keeps customer and store data protected.</p>
        </aside>

        <section className="flex items-center px-6 py-10 sm:px-12 lg:px-14">
          <div className="w-full">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-green-800"
            >
              <ArrowLeft size={16} /> Back to EcoCart
            </Link>

            <div className="mt-8 grid size-14 place-items-center rounded-2xl bg-amber-50 text-amber-700">
              <LockKeyhole size={25} />
            </div>
            <h2 className="mt-6 text-3xl font-extrabold tracking-tight text-slate-950">
              No public admin registration
            </h2>
            <p className="mt-4 leading-7 text-slate-600">
              Create a customer account for shopping. To become an administrator,
              the project owner must invite your email and assign the admin role
              in Supabase.
            </p>

            <div className="mt-7 rounded-2xl border border-amber-100 bg-amber-50/70 p-5">
              <p className="text-sm font-bold text-amber-950">Already invited?</p>
              <p className="mt-1 text-sm leading-6 text-amber-900/80">
                Open your invitation email, set a password, then sign in through
                the protected admin portal.
              </p>
            </div>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/admin/login"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-800 px-5 py-3.5 font-bold text-white transition hover:bg-green-900"
              >
                Admin sign in <ArrowRight size={17} />
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-5 py-3.5 font-bold text-slate-700 transition hover:border-green-200 hover:bg-green-50"
              >
                Customer registration
              </Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
