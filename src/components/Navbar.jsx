import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  ArrowUpRight,
  Leaf,
  LogOut,
  Menu,
  ShieldCheck,
  ShoppingCart,
  UserRound,
  X
} from 'lucide-react'
import { toast } from 'sonner'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { cart } = useCart()
  const { user, adminStatus, logout } = useAuth()
  const navigate = useNavigate()
  const isAdmin = adminStatus === 'allowed'
  const isCustomer = Boolean(user) && adminStatus === 'denied'

  const cartCount = cart.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0
  )

  const linkStyle = ({ isActive }) =>
    `rounded-full px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-green-50 text-green-900'
        : 'text-slate-600 hover:bg-slate-50 hover:text-green-800'
    }`

  const closeMenu = () => setMenuOpen(false)

  const handleLogout = async () => {
    const result = await logout()

    if (result.error) {
      toast.error(result.error.message || 'Unable to log out. Please try again.')
      return
    }

    closeMenu()
    navigate('/')
  }

  const primaryLinks = isAdmin ? (
    <>
      <NavLink to="/admin" className={linkStyle} onClick={closeMenu}>Admin dashboard</NavLink>
      <NavLink to="/shop" className={linkStyle} onClick={closeMenu}>View storefront</NavLink>
    </>
  ) : (
    <>
      <NavLink to="/" end className={linkStyle} onClick={closeMenu}>Home</NavLink>
      <NavLink to="/shop" className={linkStyle} onClick={closeMenu}>Shop</NavLink>
      {isCustomer && (
        <>
          <NavLink to="/profile" className={linkStyle} onClick={closeMenu}>Profile</NavLink>
          <NavLink to="/wishlist" className={linkStyle} onClick={closeMenu}>Wishlist</NavLink>
          <NavLink to="/impact" className={linkStyle} onClick={closeMenu}>Green Impact</NavLink>
          <NavLink to="/orders" className={linkStyle} onClick={closeMenu}>My Orders</NavLink>
        </>
      )}
    </>
  )

  return (
    <header className="sticky top-0 z-50 border-b border-green-950/5 bg-white/95 shadow-sm backdrop-blur-xl">
      <nav aria-label="Main navigation" className="mx-auto flex h-19 max-w-7xl items-center justify-between gap-5 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="group flex shrink-0 items-center gap-2.5" onClick={closeMenu}>
          <span className="grid size-10 place-items-center rounded-2xl bg-green-800 text-white shadow-sm transition group-hover:-rotate-6">
            <Leaf size={22} />
          </span>
          <span>
            <span className="block text-xl font-extrabold tracking-tight text-green-950">EcoCart</span>
            <span className="hidden text-[10px] font-semibold uppercase tracking-[0.2em] text-green-700 sm:block">Shop with impact</span>
          </span>
        </Link>

        <div className="hidden items-center gap-1 lg:flex">
          {primaryLinks}
          {!user && (
            <NavLink
              to="/admin/login"
              className={({ isActive }) =>
                `ml-1 inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition-colors ${
                  isActive ? 'bg-green-50 text-green-900' : 'text-slate-500 hover:bg-slate-50 hover:text-green-800'
                }`
              }
            >
              <ShieldCheck size={15} /> Admin portal
            </NavLink>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {(!user || isCustomer) && (
            <Link
              to="/cart"
              aria-label={`Shopping cart, ${cartCount} items`}
              className="relative inline-flex size-10 items-center justify-center rounded-full text-slate-700 transition hover:bg-green-50 hover:text-green-800"
            >
              <ShoppingCart size={21} />
              {cartCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid min-h-5 min-w-5 place-items-center rounded-full bg-green-700 px-1 text-[11px] font-bold text-white">
                  {cartCount}
                </span>
              )}
            </Link>
          )}

          {user ? (
            <div className="hidden items-center gap-2 sm:flex">
              {isAdmin || isCustomer ? (
                <Link
                  to={isAdmin ? '/admin' : '/profile'}
                  aria-label={isAdmin ? 'Open admin workspace' : 'Open my profile'}
                  className="inline-flex items-center gap-2 rounded-full border border-green-100 px-3 py-2 text-sm font-semibold text-green-900 transition hover:bg-green-50"
                >
                  <UserRound size={17} />
                  <span className="hidden xl:inline">{isAdmin ? 'Admin workspace' : 'My account'}</span>
                </Link>
              ) : (
                <span className="text-xs text-slate-500" role="status">
                  {adminStatus === 'error' ? 'Access check unavailable' : 'Verifying account...'}
                </span>
              )}
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Log out"
                className="grid size-10 place-items-center rounded-full text-slate-500 transition hover:bg-red-50 hover:text-red-700"
              >
                <LogOut size={18} />
              </button>
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                to="/login"
                className="rounded-full px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-green-800"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-1 rounded-full bg-green-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-green-900"
              >
                Join EcoCart <ArrowUpRight size={15} />
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen(open => !open)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            className="grid size-10 place-items-center rounded-full text-green-900 transition hover:bg-green-50 lg:hidden"
          >
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </nav>

      {menuOpen && (
        <div id="mobile-navigation" className="border-t border-slate-100 bg-white px-4 py-4 shadow-lg lg:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-1">
            {primaryLinks}
            <div className="mt-3 grid gap-2 border-t border-slate-100 pt-4 sm:hidden">
              {user ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-2 rounded-xl px-3 py-3 text-left font-semibold text-slate-700 hover:bg-red-50 hover:text-red-700"
                >
                  <LogOut size={18} /> Log out
                </button>
              ) : (
                <>
                  <Link to="/login" onClick={closeMenu} className="rounded-xl border border-green-100 px-4 py-3 text-center font-semibold text-green-900">
                    Sign in
                  </Link>
                  <Link to="/register" onClick={closeMenu} className="rounded-xl bg-green-800 px-4 py-3 text-center font-semibold text-white">
                    Create a customer account
                  </Link>
                  <Link to="/admin/login" onClick={closeMenu} className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50">
                    <ShieldCheck size={17} /> Admin portal
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  )
}

export default Navbar
