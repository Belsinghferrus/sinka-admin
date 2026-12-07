import { useState, useCallback } from 'react';
import FilterToolbar from '../../components/ui/FilterToolbar.jsx';
import useListQuery, { emptyPage } from '../../hooks/useListQuery.js';
import useDebouncedSearch from '../../hooks/useDebouncedSearch.js';
import { Link } from 'react-router-dom';
import {
  Package,
  Plus,
  Filter,
  Eye,
  Edit2,
  Trash2,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  X,
  Image as ImageIcon,
  RotateCcw,
} from 'lucide-react';
import productService from '../../services/product.service.js';
import categoryService from '../../services/category.service.js';
import Button from '../../components/ui/Button.jsx';
import { useRoomOptions } from '../../hooks/useRoomOptions.js';
import LoadingIndicator from '../../components/ui/LoadingIndicator.jsx';
import ProductDetailModal from '../../components/products/ProductDetailModal.jsx';
import { PRODUCT_CATEGORIES, ROUTES } from '../../constants.js';
import { formatCurrency } from '../../utils/formatCurrency.js';

const loadCategories = (_page, signal) => categoryService.getCategories('all', signal);

export function ProductsListPage() {
  const [actionError, setError] = useState(null);

  // Filters & Search state
  const { search, setSearch, query, flushSearch } = useDebouncedSearch();
  const [category, setCategory] = useState('all');
  const [categoryId, setCategoryId] = useState('all');
  const [subcategoryId, setSubcategoryId] = useState('all');
  const [roomId, setRoomId] = useState('all');
  const roomOptions = useRoomOptions('all');
  const categoryOptions = useListQuery(loadCategories);
  const { categories: mainCategories = [], subcategories = [] } = categoryOptions.data ?? {};
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'inactive' | 'featured'
  const [sort, setSort] = useState('createdAt:desc');
  const hasFilters = Boolean(search.trim() || categoryId !== 'all' || subcategoryId !== 'all'
    || roomId !== 'all' || statusFilter !== 'all' || sort !== 'createdAt:desc');

  // Deletion modal state
  const [deleteCandidate, setDeleteCandidate] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Detail / Preview modal state
  const [previewProduct, setPreviewProduct] = useState(null);

  // Feedback banner
  const [feedback, setFeedback] = useState(null);

  const matchingSubcategories = subcategories.filter((sub) => String(sub.parentId) === String(categoryId));

  const load = useCallback((page, signal) =>
    productService.getProducts({
      page, limit: 10, search: query, category, categoryId, subcategoryId, roomId,
      isActive: statusFilter === 'active' ? 'true' : statusFilter === 'inactive' ? 'false' : 'all',
      isFeatured: statusFilter === 'featured' ? 'true' : 'all', sort,
    }, signal), [query, category, categoryId, subcategoryId, roomId, statusFilter, sort]);
  const { data, error: requestError, pending, initialLoading: isLoading, setPage, refresh } = useListQuery(load);
  const { products = [], meta = emptyPage } = data ?? {};
  const error = actionError || requestError?.message;

  const handleClearFilters = () => {
    setSearch('');
    setPage(1);
    setCategory('all');
    setCategoryId('all');
    setSubcategoryId('all');
    setRoomId('all');
    setStatusFilter('all');
    setSort('createdAt:desc');
  };

  const handleDeleteConfirm = async () => {
    if (!deleteCandidate) return;
    setIsDeleting(true);
    setError(null);

    try {
      await productService.deleteProduct(deleteCandidate.id || deleteCandidate._id);
      setFeedback(`Product "${deleteCandidate.name}" deleted successfully.`);
      setDeleteCandidate(null);
      setTimeout(() => setFeedback(null), 4000);
      refresh();
    } catch (err) {
      setError(err.message || 'Failed to delete product.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="p-2 rounded-lg bg-stone-100 text-stone-800">
              <Package className="w-5 h-5 text-brand-primary" />
            </span>
            <h1 className="text-xl sm:text-2xl font-heading font-semibold text-stone-900">
              Product Catalogue
            </h1>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-stone-500">
            Manage your furniture catalogue, Cloudflare R2 media gallery, pricing, and stock levels.
          </p>
        </div>

        <Button to={ROUTES.PRODUCTS_NEW} variant="primary" icon={Plus} size="md">
          Add Product
        </Button>
      </div>

      {/* Success / Feedback Toast Banner */}
      {feedback && (
        <div
          role="status"
          className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center justify-between text-emerald-800 text-xs sm:text-sm shadow-xs animate-in fade-in"
        >
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{feedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-emerald-600 hover:text-emerald-800 p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Error Alert */}
      {error && (
        <div
          role="alert"
          className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center justify-between text-red-800 text-xs sm:text-sm shadow-xs"
        >
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => refresh()}
            className="underline font-semibold hover:text-red-900 ml-3"
          >
            Retry
          </button>
        </div>
      )}

      <FilterToolbar
        tabs={{
          label: 'Product status filters', value: statusFilter, onChange: setStatusFilter,
          options: [
            { value: 'all', label: 'All Products' }, { value: 'active', label: 'Active' },
            { value: 'inactive', label: 'Inactive' }, { value: 'featured', label: 'Featured' },
          ],
        }}
        search={{ label: 'Search products', placeholder: 'Search products by name, description, SKU...', value: search, onChange: setSearch, onApply: flushSearch }}
        filters={[
          {
            label: 'Filter by category', value: categoryId, searchable: true,
            isLoading: categoryOptions.pending,
            error: categoryOptions.error?.message,
            action: categoryOptions.error && <Button size="sm" variant="outline" className="mt-2" onClick={categoryOptions.refresh}>Retry categories</Button>,
            options: [
              { value: 'all', label: 'All Categories' },
              ...mainCategories.map((item) => ({ value: item._id || item.id, label: item.name })),
            ],
            onChange: (nextId) => {
              setCategoryId(nextId);
              if (!subcategories.some((sub) => (sub._id || sub.id) === subcategoryId && String(sub.parentId) === String(nextId))) {
                setSubcategoryId('all');
              }
              const selected = mainCategories.find((item) => (item._id || item.id) === nextId);
              setCategory(selected?.slug || 'all');
            },
          },
          {
            label: 'Filter by subcategory', value: subcategoryId, onChange: setSubcategoryId,
            disabled: categoryId === 'all' || !matchingSubcategories.length, searchable: true,
            options: [
              { value: 'all', label: 'All Subcategories' },
              ...matchingSubcategories.map((sub) => ({ value: sub._id || sub.id, label: sub.name })),
            ],
          },
          {
            label: 'Filter by room', value: roomId, onChange: setRoomId,
            isLoading: roomOptions.loading, error: roomOptions.error, searchable: true,
            options: [
              { value: 'all', label: 'All Rooms' },
              ...roomOptions.rooms.map((room) => ({ value: room._id, label: `${room.name}${room.isActive ? '' : ' (Inactive)'}` })),
            ],
            action: roomOptions.error && <Button size="sm" variant="outline" className="mt-2" onClick={roomOptions.retry}>Retry rooms</Button>,
          },
        ]}
        sort={{
          label: 'Sort products', value: sort, onChange: setSort,
          options: [
            { value: 'createdAt:desc', label: 'Newest First' },
            { value: 'price:asc', label: 'Price: Low to High' },
            { value: 'price:desc', label: 'Price: High to Low' },
            { value: 'stock:asc', label: 'Stock: Low to High' },
            { value: 'name:asc', label: 'Name: A to Z' },
          ],
        }}
        count={data?.meta?.total}
        pending={pending}
        canReset={hasFilters}
        onReset={handleClearFilters}
      />

      {/* Products Table Card */}
      <div className="bg-white rounded-lg border border-stone-200 shadow-xs overflow-hidden" aria-busy={pending}>
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-3">
            <LoadingIndicator size="lg" message="Loading product catalogue..." />
          </div>
        ) : products.length === 0 ? (
          <div className="py-16 px-4 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-stone-100 flex items-center justify-center mx-auto text-stone-400">
              <Package className="w-6 h-6" />
            </div>
            <h3 className="text-base font-heading font-semibold text-stone-900">
              No products found
            </h3>
            <p className="text-xs text-stone-500 max-w-sm mx-auto">
              {hasFilters
                ? 'Try adjusting your search criteria or resetting the applied filters.'
                : 'Get started by adding your first furniture product to the catalogue.'}
            </p>
            {!(hasFilters) && (
              <Button to={ROUTES.PRODUCTS_NEW} variant="primary" size="sm" icon={Plus}>
                Add First Product
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-200 text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                  <th scope="col" className="px-4 py-3">Product</th>
                  <th scope="col" className="px-4 py-3">Category</th>
                  <th scope="col" className="px-4 py-3">Price (₹)</th>
                  <th scope="col" className="px-4 py-3">Inventory</th>
                  <th scope="col" className="px-4 py-3">Status</th>
                  <th scope="col" className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-xs">
                {products.map((product) => {
                  const coverImage = product.thumbnail || product.images?.[0]?.url;
                  const catObj = mainCategories.find((c) => (c._id || c.id) === (product.categoryId?._id || product.categoryId));
                  const subObj = subcategories.find((c) => (c._id || c.id) === (product.subcategoryId?._id || product.subcategoryId));
                  const catLabel = catObj?.name || subObj?.parentName || product.category || 'Classification required';
                  const hasDiscount = product.originalPrice && product.originalPrice > product.price;

                  const isLowStock = product.stock > 0 && product.stock <= 5;
                  const isOutOfStock = product.stock <= 0;

                  return (
                    <tr key={product.id || product._id} className="hover:bg-stone-50/80 transition-colors">
                      {/* Product Thumbnail + Title + SKU */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center space-x-3">
                          <div className="w-12 h-12 rounded-md bg-stone-100 border border-stone-200 overflow-hidden shrink-0">
                            {coverImage ? (
                              <img
                                src={coverImage}
                                alt={product.name}
                                className="w-full h-full object-cover"
                                loading="lazy"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-stone-400">
                                <ImageIcon className="w-5 h-5" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 max-w-xs">
                            <button
                              type="button"
                              onClick={() => setPreviewProduct(product)}
                              className="font-heading font-semibold text-stone-900 hover:text-brand-primary truncate block text-left text-sm transition-colors"
                            >
                              {product.name}
                            </button>
                            <span className="text-[11px] text-stone-500 font-mono block">
                              SKU: {product.sku || 'N/A'}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-stone-100 text-stone-700 border border-stone-200">
                          {catLabel}
                        </span>
                      </td>

                      {/* Pricing */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-semibold text-stone-900">
                          {formatCurrency(product.price)}
                        </div>
                        {hasDiscount && (
                          <div className="text-[10px] text-stone-400 line-through">
                            {formatCurrency(product.originalPrice)}
                          </div>
                        )}
                      </td>

                      {/* Stock Status */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {isOutOfStock ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-red-100 text-red-800">
                            Out of Stock (0)
                          </span>
                        ) : isLowStock ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-100 text-amber-800">
                            Low Stock ({product.stock})
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium text-stone-700">
                            {product.stock} in stock
                          </span>
                        )}
                      </td>

                      {/* Active / Featured Status */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center space-x-1.5">
                          {product.isActive ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                              Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-stone-200 text-stone-600">
                              Inactive
                            </span>
                          )}
                          {product.isFeatured && (
                            <span
                              className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800"
                              title="Featured on storefront"
                            >
                              <Sparkles className="w-3 h-3 mr-0.5" />
                              Featured
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end space-x-1">
                          {/* Preview Details */}
                          <button
                            type="button"
                            onClick={() => setPreviewProduct(product)}
                            className="p-1.5 rounded-md text-stone-500 hover:text-stone-800 hover:bg-stone-100 transition-colors"
                            title="Quick View Details"
                            aria-label={`Preview ${product.name}`}
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {/* Edit */}
                          <Link
                            to={ROUTES.PRODUCTS_EDIT.replace(':id', product.id || product._id)}
                            className="p-1.5 rounded-md text-stone-500 hover:text-brand-primary hover:bg-stone-100 transition-colors"
                            title="Edit Product"
                            aria-label={`Edit ${product.name}`}
                          >
                            <Edit2 className="w-4 h-4" />
                          </Link>

                          {/* Delete */}
                          <button
                            type="button"
                            onClick={() => setDeleteCandidate(product)}
                            className="p-1.5 rounded-md text-stone-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                            title="Delete Product"
                            aria-label={`Delete ${product.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {!isLoading && meta.total > 0 && (
          <div className="px-4 py-3 border-t border-stone-200 bg-stone-50/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-600">
            <div>
              Showing <span className="font-semibold text-stone-900">{(meta.page - 1) * meta.limit + 1}</span> to{' '}
              <span className="font-semibold text-stone-900">
                {Math.min(meta.page * meta.limit, meta.total)}
              </span>{' '}
              of <span className="font-semibold text-stone-900">{meta.total}</span> products
            </div>

            <div className="flex items-center space-x-1">
              <button
                type="button"
                onClick={() => setPage(meta.page - 1)}
                disabled={pending || meta.page <= 1}
                className="px-2.5 py-1.5 border border-stone-300 rounded-md bg-white text-stone-700 hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                aria-label="Previous page"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <span className="px-3 py-1 font-medium text-stone-800">
                Page {meta.page} of {meta.totalPages}
              </span>

              <button
                type="button"
                onClick={() => setPage(meta.page + 1)}
                disabled={pending || meta.page >= meta.totalPages}
                className="px-2.5 py-1.5 border border-stone-300 rounded-md bg-white text-stone-700 hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                aria-label="Next page"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteCandidate && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-dialog-title"
        >
          <div className="bg-white rounded-xl shadow-xl border border-stone-200 max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center space-x-3 text-red-600">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5 text-red-600" />
              </div>
              <h3 id="delete-dialog-title" className="text-base font-heading font-semibold text-stone-900">
                Delete Product
              </h3>
            </div>

            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
              Are you sure you want to delete{' '}
              <strong className="text-stone-900 font-semibold">"{deleteCandidate.name}"</strong>?
              This action will remove the product and clean up its associated Cloudflare R2 images. This cannot be undone.
            </p>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteCandidate(null)}
                disabled={isDeleting}
                className="px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100 rounded-md transition-colors"
              >
                Cancel
              </button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleDeleteConfirm}
                loading={isDeleting}
                disabled={isDeleting}
              >
                Delete Product
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Product Detail Modal */}
      <ProductDetailModal
        product={previewProduct}
        rooms={roomOptions.rooms}
        roomsLoading={roomOptions.loading}
        isOpen={Boolean(previewProduct)}
        onClose={() => setPreviewProduct(null)}
      />
    </div>
  );
}

export default ProductsListPage;

