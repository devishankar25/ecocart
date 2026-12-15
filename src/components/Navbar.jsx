import { Link } from 'react-router-dom'

function Navbar() {
  return (
    <nav className="bg-white shadow-sm px-8 py-5 flex justify-between items-center">
      <Link to="/" className="text-2xl font-bold text-green-800">
        EcoCart
      </Link>

      <div className="flex gap-6">
        <Link to="/">Home</Link>
        <Link to="/shop">Shop</Link>
        <Link to="/cart">Cart</Link>
        <Link to="/login">Login</Link>
      </div>
    </nav>
  )
}

export default Navbar