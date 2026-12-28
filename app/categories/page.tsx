'use client';

import { useProtectedRoute } from '@/app/hooks/useProtected';
import { useCategories, useCreateCategory, useUpdateCategory, useDeleteCategory, useProjects, useAssets } from '@/app/hooks/useApi';
import { Card, CardHeader, CardTitle, CardBody, Button, Table, TableHead, TableBody, TableRow, TableCell, Loading, Error } from '@/app/components';
import { Plus, Trash2, Edit, ArrowRight } from 'lucide-react';
import { useState, useMemo, useEffect } from 'react';
import { getActiveProjectFilter, saveActiveProjectFilter } from '@/app/lib/projectFilter';

function CategoriesContent() {
  const { user, isLoading: authLoading } = useProtectedRoute();
  const [selectedProjectId, setSelectedProjectId] = useState<string>(() => {
    const activeProjectId = getActiveProjectFilter();
    if (activeProjectId) return activeProjectId;
    if (typeof window !== 'undefined') return localStorage.getItem('selectedProjectIdForCategories') || '';
    return '';
  });
  const [openProjectFilter, setOpenProjectFilter] = useState(false);

  // Save selected project to localStorage when it changes
  useEffect(() => {
    saveActiveProjectFilter(selectedProjectId);
    if (typeof window !== 'undefined') {
      localStorage.setItem('selectedProjectIdForCategories', selectedProjectId);
    }
  }, [selectedProjectId]);

  const { data: categoriesData, isLoading, error } = useCategories(selectedProjectId);
  const { data: projectsData } = useProjects(1, 100);
  const { data: assetsData } = useAssets(selectedProjectId, undefined, undefined, undefined, undefined, undefined, undefined, 1, 10000);
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const deleteCategory = useDeleteCategory();

  const [isCreating, setIsCreating] = useState(false);
  const [isEditing, setIsEditing] = useState<string | null>(null);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editCategoryName, setEditCategoryName] = useState('');

  const categories = categoriesData?.data || [];
  const projects = projectsData?.data || [];
  const assets = assetsData?.data || [];

  // Calculate asset count per category (total quantity) and get uncategorized assets
  const { categoriesWithCounts, uncategorizedAssets, totalCategorizedQuantity, totalUncategorizedQuantity } = useMemo(() => {
    const categoryCounts: { [key: string]: number } = {};
    const uncategorized: any[] = [];
    const categoryIds = new Set(categories.map((c: any) => c._id));
    let categorizedTotal = 0;
    let uncategorizedTotal = 0;
    
    assets.forEach((asset: any) => {
      const quantity = asset.quantity || 1;
      // Asset is uncategorized if: no categoryId, categoryId._id doesn't exist, or categoryId not in current categories list
      if (!asset.categoryId || !asset.categoryId._id || !categoryIds.has(asset.categoryId._id)) {
        uncategorized.push(asset);
        uncategorizedTotal += quantity;
      } else {
        const categoryId = asset.categoryId._id;
        categoryCounts[categoryId] = (categoryCounts[categoryId] || 0) + quantity;
        categorizedTotal += quantity;
      }
    });

    return {
      categoriesWithCounts: categories.map((category: any) => ({
        ...category,
        assetCount: categoryCounts[category._id] || 0,
      })),
      uncategorizedAssets: uncategorized,
      totalCategorizedQuantity: categorizedTotal,
      totalUncategorizedQuantity: uncategorizedTotal,
    };
  }, [categories, assets]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Element;
      if (!target.closest('.projects-dropdown-container')) setOpenProjectFilter(false);
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  if (authLoading || isLoading) return <Loading />;
  if (error) return <Error message="Failed to load categories" />;

const handleCreate = async (e: React.FormEvent) => {
  e.preventDefault();

  if (!newCategoryName.trim()) return;

  if (!selectedProjectId) {
    alert("يرجى اختيار مشروع أولاً");
    return;
  }

  try {
    await createCategory.mutateAsync({
      projectId: selectedProjectId,
      name: newCategoryName,
      parentId: undefined,
    });

    setNewCategoryName("");
    setIsCreating(false);
  } catch (error) {
    console.error(error);
    alert("فشل إنشاء الفئة");
  }
};

  const handleUpdate = async (e: React.FormEvent, id: string) => {
    e.preventDefault();
    if (!editCategoryName.trim()) return;
    
    try {
      await updateCategory.mutateAsync({ id, data: { name: editCategoryName } });
      setEditCategoryName('');
      setIsEditing(null);
    } catch (error) {
      alert('فشل تعديل الفئة');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذه الفئة؟')) return;
    
    try {
      await deleteCategory.mutateAsync(id);
    } catch (error) {
      alert('فشل حذف الفئة');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">إدارة الفئات</h1>
            <div className="text-slate-500 mt-2 font-medium flex flex-wrap items-center gap-4">
              <span>إجمالي الفئات: {categories.length}</span>
              <span className="flex items-center gap-2">
                إجمالي الرصيد (الكميات): 
                <span className="text-green-700 font-bold bg-green-100/50 px-3 py-0.5 rounded-lg border border-green-200 shadow-sm">
                  {totalCategorizedQuantity + totalUncategorizedQuantity}
                </span>
              </span>
              <span className="flex items-center gap-2">
                أصول غير موزعة: 
                <span className="text-red-700 font-bold bg-red-100/50 px-3 py-0.5 rounded-lg border border-red-200 shadow-sm">
                  {uncategorizedAssets.length} ({totalUncategorizedQuantity})
                </span>
              </span>
            </div>
          </div>
          <div className="flex gap-3">
            <div className="relative projects-dropdown-container">
              <button
                type="button"
                onClick={() => setOpenProjectFilter(!openProjectFilter)}
                className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-slate-900 bg-white flex items-center justify-between min-w-[200px]"
              >
                <span className="truncate max-w-[150px]">
                  {selectedProjectId 
                    ? projects.find((p: any) => p._id === selectedProjectId)?.name || 'مشروع محدد'
                    : 'جميع المشاريع'
                  }
                </span>
                <span className="text-slate-400 text-xs ml-2">▼</span>
              </button>
              {openProjectFilter && (
                <div className="absolute z-50 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-xl max-h-60 overflow-y-auto py-1">
                  <label key="all" className="flex items-center gap-3 px-4 py-2 hover:bg-slate-50 cursor-pointer">
                    <input
                      type="radio"
                      name="project"
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                      checked={!selectedProjectId}
                      onChange={() => setSelectedProjectId('')}
                    />
                    <span className="text-sm font-medium text-slate-700">جميع المشاريع</span>
                  </label>
                  {projects.map((p: any) => (
                    <label key={p._id} className="flex items-center gap-3 px-4 py-2 hover:bg-slate-50 cursor-pointer">
                      <input
                        type="radio"
                        name="project"
                        className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                        checked={selectedProjectId === p._id}
                        onChange={() => setSelectedProjectId(p._id)}
                      />
                      <span className="text-sm font-medium text-slate-700">{p.name}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
            <Button 
              variant="success" 
              onClick={() => setIsCreating(true)}
              className="flex items-center gap-2 shadow-sm shadow-green-500/20 hover:shadow-green-500/40 transition-all"
            >
              <Plus className="w-5 h-5" />
              إضافة فئة جديدة
            </Button>
          </div>
        </div>

        {/* Uncategorized Assets Section */}
        <Card className="mb-6 border-2 border-red-200">
          <CardHeader>
            <CardTitle className="text-red-800 flex items-center gap-2">
              <span className="text-xl">⚠️</span>
              أصول غير موزعة ({uncategorizedAssets.length} أصل - إجمالي الكمية: {totalUncategorizedQuantity})
            </CardTitle>
          </CardHeader>
          <CardBody>
            {uncategorizedAssets.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-right">
                  <thead className="bg-red-50 border-b border-red-200">
                    <tr>
                      <th className="px-4 py-3 font-bold text-red-900">اسم الأصل</th>
                      <th className="px-4 py-3 font-bold text-red-900">الرصيد</th>
                      <th className="px-4 py-3 font-bold text-red-900">المشروع</th>
                      <th className="px-4 py-3 font-bold text-red-900">الحالة</th>
                    </tr>
                  </thead>
                  <tbody>
                    {uncategorizedAssets.map((asset: any) => (
                      <tr key={asset._id} className="border-b border-red-100 hover:bg-red-50/50">
                        <td className="px-4 py-2 font-medium text-slate-800">{asset.name}</td>
                        <td className="px-4 py-2">
                          <span className="font-bold text-slate-700 bg-slate-100 px-2 py-1 rounded">
                            {asset.quantity || 1}
                          </span>
                        </td>
                        <td className="px-4 py-2 text-slate-600">{asset.projectId?.name || '-'}</td>
                        <td className="px-4 py-2">
                          <span className="text-sm font-medium">
                            {asset.condition === 'excellent' ? 'ممتاز' : 
                             asset.condition === 'good' ? 'جيد' : 
                             asset.condition === 'needs_repair' ? 'يحتاج صيانة' : 
                             'تالف / خردة'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-slate-600 font-medium text-center py-4">
                لا توجد أصول غير موزعة حالياً
              </p>
            )}
          </CardBody>
        </Card>

        {/* Create Category Form */}
        {isCreating && (
          <Card className="mb-6 border-2 border-green-200">
            <CardBody>
              <form onSubmit={handleCreate} className="flex gap-4 items-end">
                <div className="flex-1">
                  <label className="block text-sm font-bold text-slate-700 mb-2">
                    اسم الفئة
                  </label>
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="أدخل اسم الفئة..."
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 text-slate-900 font-medium"
                    autoFocus
                  />
                </div>
                <div className="flex gap-2">
                  <Button type="submit" variant="success" disabled={createCategory.isPending}>
                    {createCategory.isPending ? 'جاري الإنشاء...' : 'حفظ'}
                  </Button>
                  <Button type="button" variant="secondary" onClick={() => { setIsCreating(false); setNewCategoryName(''); }}>
                    إلغاء
                  </Button>
                </div>
              </form>
            </CardBody>
          </Card>
        )}

        <Card>
          <CardBody>
            {categories.length > 0 ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell header>اسم الفئة</TableCell>
                      <TableCell header>عدد الأصول</TableCell>
                      <TableCell header className="text-left">الإجراءات</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {categoriesWithCounts.map((category: any) => (
                      <TableRow key={category._id}>
                        <TableCell className="font-semibold text-slate-800">
                          {isEditing === category._id ? (
                            <input
                              type="text"
                              value={editCategoryName}
                              onChange={(e) => setEditCategoryName(e.target.value)}
                              className="px-3 py-1 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-slate-900 font-medium w-full"
                              autoFocus
                            />
                          ) : (
                            category.name
                          )}
                        </TableCell>
                        <TableCell>
                          <span className="font-bold text-blue-700 bg-blue-50 px-3 py-1 rounded">
                            {category.assetCount || 0}
                          </span>
                        </TableCell>
                        <TableCell className="text-left">
                          {isEditing === category._id ? (
                            <div className="flex gap-2 justify-end">
                              <Button
                                variant="success"
                                size="sm"
                                onClick={(e) => handleUpdate(e, category._id)}
                                disabled={updateCategory.isPending}
                              >
                                {updateCategory.isPending ? 'جاري الحفظ...' : 'حفظ'}
                              </Button>
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => { setIsEditing(null); setEditCategoryName(''); }}
                              >
                                إلغاء
                              </Button>
                            </div>
                          ) : (
                            <div className="flex gap-2 justify-end">
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => { setIsEditing(category._id); setEditCategoryName(category.name); }}
                                className="flex items-center gap-1"
                              >
                                <Edit className="w-4 h-4" />
                                تعديل
                              </Button>
                              <Button
                                variant="danger"
                                size="sm"
                                onClick={() => handleDelete(category._id)}
                                disabled={deleteCategory.isPending}
                                className="flex items-center gap-1"
                              >
                                <Trash2 className="w-4 h-4" />
                                حذف
                              </Button>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <p className="text-slate-600 font-medium text-center py-8">
                لا توجد فئات حالياً. ابدأ بإضافة فئة جديدة.
              </p>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

export default function CategoriesPage() {
  return (
    <CategoriesContent />
  );
}
