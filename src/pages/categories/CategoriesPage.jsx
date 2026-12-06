import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, FolderTree, Plus, Search, Pencil, Trash2 } from 'lucide-react';
import categoryService from '../../services/category.service.js';
import productService from '../../services/product.service.js';
import Button from '../../components/ui/Button.jsx';
import CustomDropdown from '../../components/ui/CustomDropdown.jsx';
import LoadingIndicator from '../../components/ui/LoadingIndicator.jsx';
import CategoryFormModal from './CategoryFormModal.jsx';

function slugify(value) {
  return String(value || '').toLowerCase().trim().replace(/&/g, '-and-').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [expanded, setExpanded] = useState({});
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [parentId, setParentId] = useState(null);
  const [form, setForm] = useState({
    name: '', slug: '', description: '', thumbnail: '', bannerImage: '',
    displayOrder: 0, isActive: true, showInNavigation: true,
    seo: { title: '', description: '' },
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [deleteCandidate, setDeleteCandidate] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await categoryService.getCategories(status);
      setCategories(data.categories || []);
      setSubcategories(data.subcategories || []);
    } catch (err) {
      setError(err.message || 'Failed to load categories.');
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  const visibleCategories = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return categories;
    return categories.filter((category) =>
      category.name.toLowerCase().includes(term) ||
      subcategories.some((sub) =>
        String(sub.parentId) === String(category._id) &&
        sub.name.toLowerCase().includes(term)
      )
    );
  }, [categories, subcategories, search]);

  const openForm = (category = null, parent = null) => {
    setFormError('');
    setEditing(category);
    setParentId(parent ? parent._id : (category?.parentId || null));
    setForm(category ? {
      name: category.name || '',
      slug: category.slug || '',
      description: category.description || '',
      thumbnail: category.thumbnail || '',
      bannerImage: category.bannerImage || '',
      displayOrder: category.displayOrder ?? 0,
      isActive: category.isActive !== false,
      showInNavigation: category.showInNavigation !== false,
      seo: category.seo || { title: '', description: '' },
    } : {
      name: '', slug: '', description: '', thumbnail: '', bannerImage: '',
      displayOrder: 0, isActive: true, showInNavigation: true,
      seo: { title: '', description: '' },
    });
    setFormOpen(true);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    setFormError('');
    try {
      const payload = {
        ...form,
        slug: form.slug || slugify(form.name),
        parentId,
        displayOrder: Number(form.displayOrder) || 0,
      };
      if (editing) {
        await categoryService.updateCategory(editing._id || editing.id, payload);
      } else {
        await categoryService.createCategory(payload);
      }
      setFeedback(editing ? 'Category updated successfully.' : 'Category created successfully.');
      setFormOpen(false);
      await load();
      setTimeout(() => setFeedback(''), 4000);
    } catch (err) {
      setFormError(err.message || 'Failed to save category.');
    } finally {
      setSaving(false);
    }
  };

  const uploadImage = async (file, field) => {
    const images = await productService.uploadImages([file]);
    setForm((current) => ({ ...current, [field]: images[0]?.url || '' }));
  };

  const confirmDelete = async () => {
    if (!deleteCandidate) return;
    try {
      await categoryService.deleteCategory(deleteCandidate._id || deleteCandidate.id);
      setFeedback('Category deleted successfully.');
      setDeleteCandidate(null);
      await load();
      setTimeout(() => setFeedback(''), 4000);
    } catch (err) {
      setError(err.message || 'Failed to delete category.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-lg bg-stone-100"><FolderTree className="w-5 h-5 text-brand-primary" /></span>
            <h1 className="text-xl sm:text-2xl font-heading font-semibold text-stone-900">Categories</h1>
          </div>
          <p className="mt-1 text-sm text-stone-500">Manage your product categories and subcategories.</p>
        </div>
        <Button onClick={() => openForm()} variant="primary" icon={Plus}>Add Category</Button>
      </div>

      {feedback && <div role="status" className="p-3 rounded-lg border border-emerald-200 bg-emerald-50 text-sm text-emerald-800">{feedback}</div>}
      {error && <div role="alert" className="p-3 rounded-lg border border-red-200 bg-red-50 text-sm text-red-800">{error}</div>}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search categories..." className="w-full pl-9 pr-3 py-2 text-sm border border-stone-300 rounded-md" />
        </div>
        <CustomDropdown
          aria-label="Filter by category status"
          className="sm:w-40"
          value={status}
          onChange={setStatus}
          options={[
            { value: 'all', label: 'All Statuses' },
            { value: 'active', label: 'Active' },
            { value: 'inactive', label: 'Inactive' },
          ]}
        />
      </div>

      <div className="bg-white border border-stone-200 rounded-lg overflow-hidden">
        {loading ? (
          <div className="py-12"><LoadingIndicator /></div>
        ) : (
          <div className="divide-y divide-stone-100">
            {visibleCategories.map((category) => {
              const id = category._id || category.id;
              const children = subcategories.filter((sub) => String(sub.parentId) === String(id));
              const isExpanded = expanded[id];
              return (
                <div key={id}>
                  <div className="grid grid-cols-[32px_minmax(180px,1fr)_110px_90px_90px_100px] items-center gap-2 px-4 py-3 text-sm">
                    <button type="button" onClick={() => setExpanded((current) => ({ ...current, [id]: !isExpanded }))} className="p-1">
                      {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                    </button>
                    <div>
                      <div className="font-semibold text-stone-900">{category.name}</div>
                      <div className="text-xs text-stone-400">Order {category.displayOrder ?? 0}</div>
                    </div>
                    <div className="text-stone-600">{children.length} subcategories</div>
                    <div className="text-stone-600">{category.productCount || 0} products</div>
                    <span className={`text-xs px-2 py-1 rounded-full w-fit ${category.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-stone-100 text-stone-600'}`}>{category.isActive ? 'Active' : 'Inactive'}</span>
                    <div className="flex justify-end gap-1">
                      <button type="button" onClick={() => openForm(category)} className="p-2 text-stone-500 hover:text-brand-primary"><Pencil className="w-4 h-4" /></button>
                      <button type="button" onClick={() => setDeleteCandidate(category)} className="p-2 text-stone-500 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                  {isExpanded && (
                    <div className="border-t border-stone-100 bg-stone-50/60">
                      {children.map((sub) => {
                        const subId = sub._id || sub.id;
                        return (
                          <div key={subId} className="grid grid-cols-[32px_minmax(180px,1fr)_90px_90px_100px] items-center gap-2 pl-12 pr-4 py-2.5 text-sm">
                            <span className="text-stone-300">└</span>
                            <span className="text-stone-800">{sub.name}</span>
                            <span className="text-stone-600">{sub.productCount || 0} products</span>
                            <span className={sub.isActive ? 'text-xs text-emerald-700' : 'text-xs text-stone-500'}>{sub.isActive ? 'Active' : 'Inactive'}</span>
                            <div className="flex justify-end gap-1">
                              <button type="button" onClick={() => openForm(sub)} className="p-2 text-stone-500 hover:text-brand-primary"><Pencil className="w-4 h-4" /></button>
                              <button type="button" onClick={() => setDeleteCandidate(sub)} className="p-2 text-stone-500 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                            </div>
                          </div>
                        );
                      })}
                      <button type="button" onClick={() => openForm(null, category)} className="ml-12 mb-3 px-3 py-1.5 text-xs font-medium text-brand-primary hover:bg-stone-100 rounded-md">
                        <Plus className="w-3.5 h-3.5 inline mr-1" />Add Subcategory
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
            {visibleCategories.length === 0 && (
              <div className="py-12 text-center text-sm text-stone-500">No categories found.</div>
            )}
          </div>
        )}
      </div>

      {formOpen && (
        <CategoryFormModal
          categories={categories}
          editing={Boolean(editing)}
          parentId={parentId}
          form={form}
          setForm={setForm}
          slugify={slugify}
          saving={saving}
          error={formError}
          onSubmit={submit}
          onUpload={uploadImage}
          onClose={() => setFormOpen(false)}
        />
      )}


      {deleteCandidate && (
        <div className="fixed inset-0 z-[60] bg-stone-900/40 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm bg-white rounded-xl shadow-xl p-5">
            <h2 className="font-semibold text-stone-900">Delete {deleteCandidate.name}?</h2>
            <p className="mt-2 text-sm text-stone-500">The backend will block deletion if subcategories or products depend on this category.</p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setDeleteCandidate(null)}>Cancel</Button>
              <Button variant="danger" onClick={confirmDelete}>Delete</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
