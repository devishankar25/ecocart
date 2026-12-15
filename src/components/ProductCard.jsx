function ProductCard({ product }) {
  return (
    <div className="bg-white rounded-xl shadow p-4">
      <img
        src={product?.image_url || '/placeholder.png'}
        alt={product?.name || 'Eco-friendly product'}
        className="w-full h-48 object-cover rounded-lg"
      />

      <h2 className="font-bold mt-3">
        {product?.name || 'Eco-friendly Product'}
      </h2>

      <p className="text-green-700 font-semibold mt-2">
        ₹{product?.price ?? 0}
      </p>
    </div>
  )
}

export default ProductCard