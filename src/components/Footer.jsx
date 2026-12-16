import { Link } from 'react-router-dom'
import { ArrowUpRight, Heart, Leaf, ShieldCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

function Footer() {
  const { user, adminStatus } = useAuth()
  const isAdmin = adminStatus === 'allowed'
  const isCustomer = Boolean(user) && adminStatus === 'denied'

  return (
    <footer className="mt-20 bg-green-950 text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_0.8fr_0.8fr] lg:px-8">
        <div>
          <Link to="/" className="inline-flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-2xl bg-green-800 text-green-200">
              <Leaf size={23} />
            </span>
            <span className="text-2xl font-extrabold tracking-tight">EcoCart</span>
          </Link>
          <p className="mt-5 max-w-md leading-7 text-green-100/80">
            Shop Green. Live Clean. Make an Impact. Discover considered,
            reusable alternatives for a more sustainable everyday.
          </p>
        </div>

        <div>
          <h2 className="text-sm font-bold uppercase tracking-[0.18em] text-green-300">
            Explore
          </h2>
          <div className="mt-5 flex flex-col gap-3 text-sm text-green-50/85">
            <Link to="/" className="w-fit transition hover:text-white">Home</Link>
            <Link to="/shop" className="w-fit transition hover:text-white">Shop products</Link>
            <Link to="/about" className="w-fit transition hover:text-white">About & FAQs</Link>
            <Link to="/contact" className="w-fit transition hover:text-white">Contact support</Link>
            {(!user || isCustomer) && (
              <>
                <Link to="/cart" className="w-fit transition hover:text-white">Shopping cart</Link>
                {isCustomer && (
                  <>
                    <Link to="/profile" className="w-fit transition hover:text-white">My profile</Link>
                    <Link to="/orders" className="w-fit transition hover:text-white">My orders</Link>
                    <Link to="/impact" className="w-fit transition hover:text-white">My green impact</Link>
                  </>
                )}
              </>
            )}
          </div>
        </div>

        <div>
          <h2 className="text-sm font-bold uppercase tracking-[0.18em] text-green-300">
            Your account
          </h2>
          <div className="mt-5 flex flex-col gap-3 text-sm text-green-50/85">
            {user ? (
              isAdmin ? (
                <>
                  <Link to="/admin" className="w-fit transition hover:text-white">Store administration</Link>
                </>
              ) : isCustomer ? (
                <Link to="/profile" className="w-fit transition hover:text-white">My account</Link>
              ) : (
                <span className="text-green-100/70">Verifying account access...</span>
              )
            ) : (
              <>
                <Link to="/login" className="w-fit transition hover:text-white">Customer sign in</Link>
                <Link to="/register" className="w-fit transition hover:text-white">Create an account</Link>
                <Link to="/admin/login" className="inline-flex w-fit items-center gap-2 transition hover:text-white">
                  <ShieldCheck size={15} /> Admin portal <ArrowUpRight size={14} />
                </Link>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-5 text-xs text-green-100/70 sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <p>© {new Date().getFullYear()} EcoCart. All rights reserved.</p>
          <p className="flex items-center gap-1">
            Made with <Heart size={13} className="fill-red-400 text-red-400" /> for a greener planet.
          </p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
