import { NavLink } from 'react-router-dom'
import { Award, Heart, Package, UserRound } from 'lucide-react'

const links = [
  { to: '/profile', label: 'Profile', icon: UserRound },
  { to: '/orders', label: 'My orders', icon: Package },
  { to: '/wishlist', label: 'Wishlist', icon: Heart },
  { to: '/impact', label: 'Green impact', icon: Award }
]

export default function AccountNavigation() {
  return (
    <nav
      aria-label="Customer account"
      className="mb-8 flex gap-2 overflow-x-auto rounded-2xl border border-slate-100 bg-white p-2 shadow-sm"
    >
      {links.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            `inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              isActive
                ? 'bg-green-800 text-white'
                : 'text-slate-600 hover:bg-green-50 hover:text-green-900'
            }`
          }
        >
          <Icon size={16} />
          {label}
        </NavLink>
      ))}
    </nav>
  )
}
