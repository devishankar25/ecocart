import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts'
import { BarChart3, Boxes, CircleDollarSign, LoaderCircle, Mail, Package, Users } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '../lib/supabase'

const EMPTY_PRODUCT = {
  name: '',
  slug: '',
  description: '',
  category_id: '',
  price: '',
  stock: '',
  image_url: '',
  material_score: 50,
  packaging_score: 50,
  durability_score: 50,
  is_active: true
}

const TABS = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'products', label: 'Products', icon: Boxes },
  { id: 'orders', label: 'Orders', icon: Package },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'messages', label: 'Support inbox', icon: Mail }
]

function formatCurrency(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`
}

function toSlug(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function StatCard({ icon: Icon, label, value, note }) {
  return (
    <article className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-gray-500">{label}</p>
          <p className="mt-2 text-2xl font-bold text-green-950">{value}</p>
          <p className="mt-1 text-xs text-gray-500">{note}</p>
        </div>
        <span className="rounded-xl bg-green-50 p-3 text-green-700">
          <Icon size={20} />
        </span>
      </div>
    </article>
  )
}

export default function Admin() {
  const [activeTab, setActiveTab] = useState('overview')
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [orders, setOrders] = useState([])
  const [customers, setCustomers] = useState([])
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT)
  const [editingProductId, setEditingProductId] = useState(null)
  const [savingProduct, setSavingProduct] = useState(false)
  const [deletingProductId, setDeletingProductId] = useState(null)
  const [statusChanges, setStatusChanges] = useState({})
  const [updatingOrderId, setUpdatingOrderId] = useState(null)
  const [messageStatusChanges, setMessageStatusChanges] = useState({})
  const [updatingMessageId, setUpdatingMessageId] = useState(null)

  const fetchAdminData = useCallback(async () => {
      const [
        productsResult,
        categoriesResult,
        ordersResult,
        customersResult,
        messagesResult
      ] = await Promise.all([
        supabase
          .from('products')
          .select('id, category_id, slug, name, description, price, stock, image_url, material_score, packaging_score, durability_score, eco_score, is_active')
          .order('created_at', { ascending: false }),
        supabase
          .from('categories')
          .select('id, name')
          .order('name', { ascending: true }),
        supabase
          .from('orders')
          .select('id, user_id, total_amount, status, created_at, order_items(product_id, product_name, quantity, unit_price)')
          .order('created_at', { ascending: false }),
        supabase
          .from('profiles')
          .select('id, full_name, email, created_at')
          .eq('role', 'customer')
          .order('created_at', { ascending: false }),
        supabase
          .from('contact_messages')
          .select('id, user_id, name, email, subject, message, status, created_at')
          .order('created_at', { ascending: false })
      ])

      const failedResult = [
        productsResult,
        categoriesResult,
        ordersResult,
        customersResult,
        messagesResult
      ].find(result => result.error)
      if (failedResult) throw failedResult.error

      return {
        products: productsResult.data || [],
        categories: categoriesResult.data || [],
        orders: ordersResult.data || [],
        customers: customersResult.data || [],
        messages: messagesResult.data || []
      }
  }, [])

  useEffect(() => {
    let active = true

    fetchAdminData()
      .then(data => {
        if (!active) return
        setProducts(data.products)
        setCategories(data.categories)
        setOrders(data.orders)
        setCustomers(data.customers)
        setMessages(data.messages)
        setLoading(false)
      })
      .catch(error => {
        console.error('Admin dashboard loading error:', error)
        if (!active) return
        setLoadError(error.message || 'Unable to load admin dashboard data.')
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [fetchAdminData, reloadKey])

  const refreshAdminData = () => {
    setLoading(true)
    setLoadError('')
    setReloadKey(key => key + 1)
  }

  const deliveredOrders = useMemo(
    () => orders.filter(order => order.status === 'delivered'),
    [orders]
  )
  const deliveredSales = useMemo(
    () => deliveredOrders.reduce(
      (total, order) => total + Math.round(Number(order.total_amount || 0) * 100),
      0
    ) / 100,
    [deliveredOrders]
  )
  const monthlySales = useMemo(() => {
    const now = new Date()
    const months = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + index, 1))
      const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
      return {
        key,
        month: date.toLocaleDateString('en-IN', { month: 'short', timeZone: 'UTC' }),
        salesPaise: 0,
        orders: 0
      }
    })
    const monthsByKey = new Map(months.map(month => [month.key, month]))

    for (const order of deliveredOrders) {
      const date = new Date(order.created_at)
      const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
      const month = monthsByKey.get(key)
      if (month) {
        month.salesPaise += Math.round(Number(order.total_amount || 0) * 100)
        month.orders += 1
      }
    }

    return months.map(({ salesPaise, ...month }) => ({
      ...month,
      sales: salesPaise / 100
    }))
  }, [deliveredOrders])
  const bestSellers = useMemo(() => {
    const productsById = new Map()

    for (const order of deliveredOrders) {
      for (const item of order.order_items || []) {
        const key = item.product_id == null
          ? `deleted:${item.product_name}`
          : `product:${item.product_id}`
        const current = productsById.get(key) || {
          name: item.product_name,
          quantity: 0,
          salesPaise: 0
        }
        current.quantity += Number(item.quantity || 0)
        current.salesPaise += Number(item.quantity || 0) * Math.round(Number(item.unit_price || 0) * 100)
        productsById.set(key, current)
      }
    }

    return [...productsById.values()]
      .sort((a, b) => b.quantity - a.quantity || b.salesPaise - a.salesPaise || a.name.localeCompare(b.name))
      .slice(0, 5)
      .map(({ salesPaise, ...product }) => ({
        ...product,
        sales: salesPaise / 100
      }))
  }, [deliveredOrders])

  const updateProductForm = (event) => {
    const { name, value, type, checked } = event.target
    setProductForm(current => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value
    }))
  }

  const editProduct = (product) => {
    setEditingProductId(product.id)
    setProductForm({
      name: product.name || '',
      slug: product.slug || '',
      description: product.description || '',
      category_id: product.category_id ? String(product.category_id) : '',
      price: String(product.price ?? ''),
      stock: String(product.stock ?? ''),
      image_url: product.image_url || '',
      material_score: product.material_score ?? 50,
      packaging_score: product.packaging_score ?? 50,
      durability_score: product.durability_score ?? 50,
      is_active: product.is_active
    })
    document.getElementById('product-editor')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    })
  }

  const resetProductForm = () => {
    setEditingProductId(null)
    setProductForm(EMPTY_PRODUCT)
  }

  const saveProduct = async (event) => {
    event.preventDefault()
    setSavingProduct(true)

    try {
      const payload = {
        name: productForm.name.trim(),
        slug: toSlug(productForm.slug || productForm.name),
        description: productForm.description.trim(),
        category_id: productForm.category_id ? Number(productForm.category_id) : null,
        price: Number(productForm.price),
        stock: Number(productForm.stock),
        image_url: productForm.image_url.trim() || null,
        material_score: Number(productForm.material_score),
        packaging_score: Number(productForm.packaging_score),
        durability_score: Number(productForm.durability_score),
        is_active: productForm.is_active
      }

      const result = editingProductId
        ? await supabase.from('products').update(payload).eq('id', editingProductId)
        : await supabase.from('products').insert(payload)

      if (result.error) {
        toast.error(result.error.message)
      } else {
        toast.success(editingProductId ? 'Product updated.' : 'Product created.')
        resetProductForm()
        refreshAdminData()
      }
    } catch (error) {
      console.error('Product save error:', error)
      toast.error(error.message || 'Unable to save product.')
    } finally {
      setSavingProduct(false)
    }
  }

  const archiveProduct = async (product) => {
    try {
      const { error } = await supabase
        .from('products')
        .update({ is_active: false })
        .eq('id', product.id)

      if (error) {
        toast.error(error.message)
      } else {
        toast.success('Product archived.')
        refreshAdminData()
      }
    } catch (error) {
      console.error('Product archive error:', error)
      toast.error(error.message || 'Unable to archive product.')
    }
  }

  const deleteProduct = async (product) => {
    const confirmed = window.confirm(
      `Permanently delete "${product.name}"? Existing order history will keep its saved product details.`
    )
    if (!confirmed) return

    setDeletingProductId(product.id)
    try {
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', product.id)

      if (error) {
        toast.error(error.message)
      } else {
        toast.success('Product permanently deleted.')
        refreshAdminData()
      }
    } catch (error) {
      console.error('Product deletion error:', error)
      toast.error(error.message || 'Unable to delete product.')
    } finally {
      setDeletingProductId(null)
    }
  }

  const updateOrderStatus = async (order) => {
    const nextStatus = statusChanges[order.id]
    if (!nextStatus || nextStatus === order.status) return

    setUpdatingOrderId(order.id)
    try {
      const { error } = await supabase.rpc('admin_update_order_status', {
        p_order_id: order.id,
        p_status: nextStatus
      })

      if (error) {
        toast.error(error.message)
      } else {
        toast.success(`Order #${order.id} updated to ${nextStatus}.`)
        setStatusChanges(current => {
          const updated = { ...current }
          delete updated[order.id]
          return updated
        })
        refreshAdminData()
      }
    } catch (error) {
      console.error('Order status update error:', error)
      toast.error(error.message || 'Unable to update order status.')
    } finally {
      setUpdatingOrderId(null)
    }
  }

  const updateSupportStatus = async (message) => {
    const nextStatus = messageStatusChanges[message.id]
    if (!nextStatus || nextStatus === message.status) return

    setUpdatingMessageId(message.id)
    try {
      const { data, error } = await supabase
        .from('contact_messages')
        .update({ status: nextStatus })
        .eq('id', message.id)
        .select('id, status')
        .single()

      if (error) throw error

      setMessages(current => current.map(item => (
        item.id === data.id ? { ...item, status: data.status } : item
      )))
      setMessageStatusChanges(current => {
        const updated = { ...current }
        delete updated[message.id]
        return updated
      })
      toast.success('Support request status updated.')
    } catch (error) {
      console.error('Support request update error:', error)
      toast.error(error.message || 'Unable to update this support request.')
    } finally {
      setUpdatingMessageId(null)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-green-800" role="status">
        <LoaderCircle className="animate-spin" />
        Loading admin dashboard...
      </div>
    )
  }

  return (
    <main className="min-h-[60vh] bg-[#f7f8f2] px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-wrap items-end justify-between gap-5 rounded-3xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-green-50 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.17em] text-green-800">
              <span className="size-2 rounded-full bg-green-600" />
              Verified administrator workspace
            </p>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-green-950 md:text-4xl">
              Store dashboard
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              Manage the catalog, orders, and customers. Analytics use delivered orders from your live Supabase data.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/shop"
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-green-200 hover:bg-green-50"
            >
              View storefront
            </Link>
            <button
              type="button"
              onClick={refreshAdminData}
              className="rounded-xl bg-green-800 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-green-950"
            >
              Refresh data
            </button>
          </div>
        </header>

        {loadError && (
          <div className="mt-8 rounded-xl border border-red-200 bg-red-50 p-5 text-red-800" role="alert">
            <p>{loadError}</p>
            <p className="mt-2 text-sm">
              Confirm the EcoCart migration is applied and that this account has the admin role.
            </p>
          </div>
        )}

        <div role="group" aria-label="Admin dashboard sections" className="mt-7 flex gap-2 overflow-x-auto rounded-2xl border border-slate-100 bg-white p-2 shadow-sm">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              aria-pressed={activeTab === id}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                activeTab === id
                  ? 'bg-green-900 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-green-50 hover:text-green-900'
              }`}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </div>

        {!loadError && activeTab === 'overview' && (
          <section className="mt-7 space-y-7">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
              <StatCard
                icon={CircleDollarSign}
                label="Total sales"
                value={formatCurrency(deliveredSales)}
                note="Net revenue from delivered orders"
              />
              <StatCard
                icon={Package}
                label="Completed orders"
                value={deliveredOrders.length}
                note="Orders marked delivered"
              />
              <StatCard
                icon={Package}
                label="Total orders"
                value={orders.length}
                note="All statuses, from the database"
              />
              <StatCard
                icon={Boxes}
                label="Active products"
                value={products.filter(product => product.is_active).length}
                note="Products visible in the shop"
              />
              <StatCard
                icon={Users}
                label="Customers"
                value={customers.length}
                note="Registered customer accounts"
              />
            </div>

            <div className="grid gap-6 lg:grid-cols-[1.4fr_0.8fr]">
              <section className="rounded-2xl bg-white p-5 shadow-sm">
                <h2 className="text-lg font-extrabold text-green-950">Delivered sales · last 6 months</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Completed orders grouped by order month.
                </p>
                <div className="mt-4 h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={monthlySales} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip formatter={(value, name) => (
                        name === 'sales' ? formatCurrency(value) : value
                      )} />
                      <Legend />
                      <Line type="monotone" dataKey="sales" name="Sales" stroke="#15803d" strokeWidth={3} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </section>

              <section className="rounded-2xl bg-white p-5 shadow-sm">
                <h2 className="text-lg font-extrabold text-green-950">Best sellers</h2>
                <p className="mt-1 text-xs text-slate-500">Ranked by delivered units sold.</p>
                {bestSellers.length === 0 ? (
                  <p className="py-12 text-center text-sm text-gray-500">
                    Delivered order items will appear here.
                  </p>
                ) : (
                  <div className="mt-4 h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={bestSellers} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 4 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis type="number" allowDecimals={false} />
                        <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="quantity" name="Units sold" fill="#16a34a" radius={[0, 5, 5, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </section>
            </div>
          </section>
        )}

        {!loadError && activeTab === 'products' && (
          <section className="mt-7 grid items-start gap-6 xl:grid-cols-[0.8fr_1.2fr]">
            <form
              id="product-editor"
              onSubmit={saveProduct}
              className="space-y-4 rounded-2xl bg-white p-6 shadow-sm"
            >
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  {editingProductId ? 'Edit product' : 'Add product'}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Eco Score = Material × 0.40 + Packaging × 0.30 + Durability × 0.30.
                </p>
              </div>

              <label className="block text-sm font-medium text-gray-700">
                Product name
                <input
                  required
                  name="name"
                  value={productForm.name}
                  onChange={updateProductForm}
                  className="mt-1 w-full rounded-lg border px-3 py-2.5"
                />
              </label>
              <label className="block text-sm font-medium text-gray-700">
                Slug (optional)
                <input
                  name="slug"
                  value={productForm.slug}
                  onChange={updateProductForm}
                  placeholder={toSlug(productForm.name) || 'product-name'}
                  className="mt-1 w-full rounded-lg border px-3 py-2.5"
                />
              </label>
              <label className="block text-sm font-medium text-gray-700">
                Description
                <textarea
                  name="description"
                  value={productForm.description}
                  onChange={updateProductForm}
                  rows={3}
                  className="mt-1 w-full rounded-lg border px-3 py-2.5"
                />
              </label>
              <label className="block text-sm font-medium text-gray-700">
                Category
                <select
                  name="category_id"
                  value={productForm.category_id}
                  onChange={updateProductForm}
                  className="mt-1 w-full rounded-lg border bg-white px-3 py-2.5"
                >
                  <option value="">Uncategorized</option>
                  {categories.map(category => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-sm font-medium text-gray-700">
                  Price (₹)
                  <input
                    required
                    min="0"
                    step="0.01"
                    type="number"
                    name="price"
                    value={productForm.price}
                    onChange={updateProductForm}
                    className="mt-1 w-full rounded-lg border px-3 py-2.5"
                  />
                </label>
                <label className="block text-sm font-medium text-gray-700">
                  Stock
                  <input
                    required
                    min="0"
                    step="1"
                    type="number"
                    name="stock"
                    value={productForm.stock}
                    onChange={updateProductForm}
                    className="mt-1 w-full rounded-lg border px-3 py-2.5"
                  />
                </label>
              </div>
              <label className="block text-sm font-medium text-gray-700">
                Image URL
                <input
                  type="url"
                  name="image_url"
                  value={productForm.image_url}
                  onChange={updateProductForm}
                  className="mt-1 w-full rounded-lg border px-3 py-2.5"
                />
              </label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  ['material_score', 'Material'],
                  ['packaging_score', 'Packaging'],
                  ['durability_score', 'Durability']
                ].map(([name, label]) => (
                  <label key={name} className="block text-sm font-medium text-gray-700">
                    {label} / 100
                    <input
                      required
                      min="0"
                      max="100"
                      step="1"
                      type="number"
                      name={name}
                      value={productForm[name]}
                      onChange={updateProductForm}
                      className="mt-1 w-full rounded-lg border px-2 py-2.5"
                    />
                  </label>
                ))}
              </div>
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  name="is_active"
                  checked={productForm.is_active}
                  onChange={updateProductForm}
                />
                Visible in shop
              </label>
              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="flex-1 rounded-xl bg-green-700 px-4 py-3 font-semibold text-white hover:bg-green-800 disabled:opacity-50"
                >
                  {savingProduct ? 'Saving...' : editingProductId ? 'Save changes' : 'Create product'}
                </button>
                {editingProductId && (
                  <button
                    type="button"
                    onClick={resetProductForm}
                    className="rounded-xl border px-4 py-3 text-gray-700"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
              <div className="border-b p-5">
                <h2 className="text-xl font-bold text-gray-900">Store products</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-170 text-left text-sm">
                  <thead className="bg-gray-50 text-gray-500">
                    <tr>
                      <th className="px-4 py-3">Product</th>
                      <th className="px-4 py-3">Price</th>
                      <th className="px-4 py-3">Stock</th>
                      <th className="px-4 py-3">Eco Score</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {products.map(product => (
                      <tr key={product.id}>
                        <td className="px-4 py-3 font-medium text-gray-900">{product.name}</td>
                        <td className="px-4 py-3">{formatCurrency(product.price)}</td>
                        <td className="px-4 py-3">{product.stock}</td>
                        <td className="px-4 py-3">{product.eco_score}/100</td>
                        <td className="px-4 py-3">
                          {product.is_active ? 'Active' : 'Archived'}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex gap-3">
                            <button
                              type="button"
                              onClick={() => editProduct(product)}
                              className="font-semibold text-green-700 hover:underline"
                            >
                              Edit
                            </button>
                            {product.is_active && (
                              <button
                                type="button"
                                onClick={() => archiveProduct(product)}
                                className="font-semibold text-red-600 hover:underline"
                              >
                                Archive
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={deletingProductId === product.id}
                              onClick={() => deleteProduct(product)}
                              className="font-semibold text-red-700 hover:underline disabled:opacity-50"
                            >
                              {deletingProductId === product.id ? 'Deleting...' : 'Delete'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {products.length === 0 && (
                      <tr>
                        <td colSpan="6" className="px-4 py-10 text-center text-gray-500">
                          No products in the catalog.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {!loadError && activeTab === 'orders' && (
          <section className="mt-7 overflow-hidden rounded-2xl bg-white shadow-sm">
            <div className="border-b p-5">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Manage orders</h2>
                <p className="mt-1 text-sm text-gray-500">Checkout payments are simulated for this project; no money is collected.</p>
              </div>
              <p className="mt-1 text-sm text-gray-500">
                Status changes are checked by the database and delivered orders award points once.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-195 text-left text-sm">
                <thead className="bg-gray-50 text-gray-500">
                  <tr>
                    <th className="px-4 py-3">Order</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Items</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Update</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {orders.map(order => {
                    const allowedStatuses = order.status === 'pending'
                      ? ['confirmed', 'processing', 'cancelled']
                      : order.status === 'confirmed'
                        ? ['processing', 'shipped', 'cancelled']
                        : order.status === 'processing'
                          ? ['shipped', 'cancelled']
                          : order.status === 'shipped'
                            ? ['delivered', 'cancelled']
                            : []
                    const nextStatus = statusChanges[order.id] || ''

                    return (
                      <tr key={order.id}>
                        <td className="px-4 py-4 font-semibold">#{order.id}</td>
                        <td className="px-4 py-4">
                          {new Date(order.created_at).toLocaleDateString('en-IN')}
                        </td>
                        <td className="px-4 py-4">
                          {(order.order_items || []).reduce((sum, item) => sum + item.quantity, 0)}
                        </td>
                        <td className="px-4 py-4">{formatCurrency(order.total_amount)}</td>
                        <td className="px-4 py-4 capitalize">{order.status}</td>
                        <td className="px-4 py-4">
                          {allowedStatuses.length === 0 ? (
                            <span className="text-gray-400">Final</span>
                          ) : (
                            <div className="flex items-center gap-2">
                              <select
                                value={nextStatus}
                                onChange={event => setStatusChanges(current => ({
                                  ...current,
                                  [order.id]: event.target.value
                                }))}
                                aria-label={`New status for order ${order.id}`}
                                className="rounded-lg border bg-white px-2 py-2"
                              >
                                <option value="">Choose</option>
                                {allowedStatuses.map(status => (
                                  <option key={status} value={status}>{status}</option>
                                ))}
                              </select>
                              <button
                                type="button"
                                disabled={!nextStatus || updatingOrderId === order.id}
                                onClick={() => updateOrderStatus(order)}
                                className="rounded-lg bg-green-700 px-3 py-2 font-semibold text-white disabled:opacity-40"
                              >
                                Save
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                  {orders.length === 0 && (
                    <tr>
                      <td colSpan="6" className="px-4 py-10 text-center text-gray-500">
                        No orders have been placed yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {!loadError && activeTab === 'customers' && (
          <section className="mt-7 overflow-hidden rounded-2xl bg-white shadow-sm">
            <div className="border-b p-5">
              <h2 className="text-xl font-bold text-gray-900">Customers</h2>
              <p className="mt-1 text-sm text-gray-500">
                Customer details are visible only to authorized administrators.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-130 text-left text-sm">
                <thead className="bg-gray-50 text-gray-500">
                  <tr>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {customers.map(customer => (
                    <tr key={customer.id}>
                      <td className="px-4 py-4 font-medium text-gray-900">
                        {customer.full_name || 'EcoCart customer'}
                      </td>
                      <td className="px-4 py-4">{customer.email}</td>
                      <td className="px-4 py-4">
                        {new Date(customer.created_at).toLocaleDateString('en-IN')}
                      </td>
                    </tr>
                  ))}
                  {customers.length === 0 && (
                    <tr>
                      <td colSpan="3" className="px-4 py-10 text-center text-gray-500">
                        No customers have registered yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {!loadError && activeTab === 'messages' && (
          <section className="mt-7 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-5">
              <h2 className="text-xl font-bold text-gray-900">Customer support requests</h2>
              <p className="mt-1 text-sm text-gray-500">
                Messages are visible only to authorized administrators and their customer.
                Use the reply link to respond from your email app.
              </p>
            </div>
            {messages.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-8 text-center text-sm text-slate-600">
                No support requests have been submitted.
              </p>
            ) : (
              <div className="space-y-4">
                {messages.map(message => {
                  const nextStatus = messageStatusChanges[message.id] ?? message.status
                  return (
                    <article key={message.id} className="rounded-xl border border-slate-100 p-5">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="min-w-0">
                          <h3 className="font-bold text-slate-900">{message.subject}</h3>
                          <p className="mt-1 text-sm text-slate-600">
                            {message.name} · <a className="text-green-800 underline" href={`mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.subject}`)}`}>{message.email}</a>
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {new Date(message.created_at).toLocaleString('en-IN')}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <select
                            value={nextStatus}
                            onChange={event => setMessageStatusChanges(current => ({
                              ...current,
                              [message.id]: event.target.value
                            }))}
                            aria-label={`Support request status for ${message.subject}`}
                            className="rounded-lg border bg-white px-3 py-2 text-sm"
                          >
                            <option value="open">Open</option>
                            <option value="resolved">Resolved</option>
                          </select>
                          <button
                            type="button"
                            disabled={nextStatus === message.status || updatingMessageId === message.id}
                            onClick={() => updateSupportStatus(message)}
                            className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {updatingMessageId === message.id ? 'Saving...' : 'Save'}
                          </button>
                        </div>
                      </div>
                      <p className="mt-4 whitespace-pre-wrap border-t border-slate-100 pt-4 text-sm leading-6 text-slate-700">
                        {message.message}
                      </p>
                    </article>
                  )
                })}
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  )
}
