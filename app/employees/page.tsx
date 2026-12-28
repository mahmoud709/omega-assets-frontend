'use client';

import { useProtectedRoute } from '@/app/hooks/useProtected';
import { useEmployees, useAllEmployees, useCreateEmployee, useUpdateEmployee, useProjects, useDeleteEmployee, useAssets } from '@/app/hooks/useApi';
import { Card, CardHeader, CardTitle, CardBody, Button, Table, TableHead, TableBody, TableRow, TableCell, Loading } from '@/app/components';
import { useState, useEffect, Suspense } from 'react';
import { Plus, Users, Trash2, Pencil, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { getActiveProjectFilter, saveActiveProjectFilter } from '@/app/lib/projectFilter';

function EmployeesContent() {
  const { user, isLoading: authLoading } = useProtectedRoute();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [showAddForm, setShowAddForm] = useState(false);
  const [projectId, setProjectId] = useState('');
  const [filterProjectId, setFilterProjectId] = useState(searchParams.get('project') || getActiveProjectFilter());
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [page, setPage] = useState(parseInt(searchParams.get('page') || '1'));
  const [employeesList, setEmployeesList] = useState<any[]>([{ name: '', employeeCode: '', department: '', isOffice: false, members: [], memberSearch: '' }]);

  // Sync state changes to URL search parameters
  useEffect(() => {
    saveActiveProjectFilter(filterProjectId);
  }, [filterProjectId]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (page > 1) params.set('page', String(page));
    if (search) params.set('search', search);
    if (filterProjectId) params.set('project', filterProjectId);

    const queryString = params.toString();
    const newPath = `/employees${queryString ? `?${queryString}` : ''}`;
    
    if (typeof window !== 'undefined' && window.location.search !== (queryString ? `?${queryString}` : '')) {
      router.replace(newPath, { scroll: false });
    }
  }, [page, search, filterProjectId, router]);

  // Sync URL search parameters back to state (e.g. on browser Back/Forward navigation)
  useEffect(() => {
    const pageVal = parseInt(searchParams.get('page') || '1');
    const searchVal = searchParams.get('search') || '';
    const projectVal = searchParams.get('project') || '';

    if (page !== pageVal) setPage(pageVal);
    if (search !== searchVal) setSearch(searchVal);
    if (searchParams.has('project') && filterProjectId !== projectVal) setFilterProjectId(projectVal);
  }, [searchParams]);

  const { data: projectsData } = useProjects(1, 100);
  const projects = projectsData?.data || [];

  const { data: employeesData, isLoading: employeesLoading } = useEmployees(
    filterProjectId || (user?.role !== 'admin' ? user?.siteId : undefined),
    search || undefined,
    page,
    20
  );
  const employees = employeesData?.data || [];
  const pagination = employeesData?.pagination || { total: 0, page: 1, pages: 1 };
  
  const { data: allEmployeesData } = useAllEmployees(filterProjectId || (user?.role !== 'admin' ? user?.siteId : undefined));
  const allEmployees = allEmployeesData?.data || [];

  // Extract unique departments for the smart dropdown
  const existingDepartments = Array.from(new Set(allEmployees.map((emp: any) => emp.department).filter(Boolean)));

  const createEmployee = useCreateEmployee();
  const updateEmployee = useUpdateEmployee();
  const deleteEmployee = useDeleteEmployee();

  const [editingEmployee, setEditingEmployee] = useState<any>(null);
  const [deletingEmployee, setDeletingEmployee] = useState<any>(null);
  const [reassignments, setReassignments] = useState<Record<string, string>>({});

  console.log('DEBUG EMPLOYEES:', {
    allEmployeesLength: allEmployees.length,
    allEmployeesNames: allEmployees.map((e: any) => e.name),
    deletingEmployeeName: deletingEmployee?.name,
    deletingEmployeeId: deletingEmployee?._id,
    filterProjectId,
    userSiteId: user?.siteId,
    userRole: user?.role
  });

  useEffect(() => {
    if (deletingEmployee) {
      setReassignments({});
    }
  }, [deletingEmployee]);

  const { data: deletingEmployeeAssetsData, isLoading: deletingEmployeeAssetsLoading } = useAssets(
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    deletingEmployee?._id,
    undefined,
    1,
    100,
    !!deletingEmployee
  );
  const deletingEmployeeAssets = deletingEmployeeAssetsData?.data || [];

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmployee) return;
    try {
      const primaryPid = editingEmployee.projectId || (editingEmployee.projectIds && editingEmployee.projectIds[0]) || '';
      const pIds = editingEmployee.projectIds && editingEmployee.projectIds.length > 0 
        ? editingEmployee.projectIds 
        : (primaryPid ? [primaryPid] : []);

      await updateEmployee.mutateAsync({
        id: editingEmployee._id,
        data: {
          name: editingEmployee.name,
          employeeCode: editingEmployee.employeeCode,
          department: editingEmployee.department,
          projectId: primaryPid,
          projectIds: pIds,
          isOffice: editingEmployee.isOffice,
          members: editingEmployee.members,
        }
      });
      setEditingEmployee(null);
    } catch (error) {
      console.error('Failed to update employee:', error);
      alert('فشل في تحديث بيانات الموظف');
    }
  };

  useEffect(() => {
    if (projects.length === 1 && user?.siteId) {
      setProjectId(projects[0]._id);
    }
  }, [projects, user]);

  const handleEmployeeChange = (index: number, field: string, value: any) => {
    const updated = [...employeesList];
    updated[index] = { ...updated[index], [field]: value };
    setEmployeesList(updated);
  };

  const addEmployeeRow = () => {
    setEmployeesList([...employeesList, { name: '', employeeCode: '', department: '', isOffice: false, members: [], memberSearch: '' }]);
  };

  const removeEmployeeRow = (index: number) => {
    const updated = employeesList.filter((_, i) => i !== index);
    setEmployeesList(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId || employeesList.length === 0) return;
    
    const validEmployees = employeesList.filter(emp => emp.name.trim() !== '');
    if (validEmployees.length === 0) return;

    try {
      await createEmployee.mutateAsync({ projectId, employees: validEmployees });
      setShowAddForm(false);
      setEmployeesList([{ name: '', employeeCode: '', department: '' }]);
    } catch (error) {
      alert('فشل إضافة الموظفين');
    }
  };

  if (authLoading) return <Loading />;

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-8 h-8 text-blue-600" />
            مستلمي العهد / الموظفين
          </h1>
          <Button variant="success" className="flex items-center gap-2 font-bold" onClick={() => setShowAddForm(!showAddForm)}>
            <Plus className="w-4 h-4" />
            إضافة موظفين
          </Button>
        </div>

        {/* Filters */}
        <div className="mb-6 bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row gap-4 items-center justify-between" dir="rtl">
          <div className="flex gap-4 items-center w-full md:w-auto">
            <label className="font-bold text-slate-700 whitespace-nowrap">تصفية بالمشروع:</label>
            <select
              value={filterProjectId}
              onChange={(e) => { setFilterProjectId(e.target.value); setPage(1); }}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 text-slate-900 font-bold bg-slate-50"
              disabled={projects.length === 1 && !!user?.siteId}
            >
              <option value="">جميع المشاريع</option>
              {projects.map((p: any) => (
                <option key={p._id} value={p._id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div className="w-full md:w-1/3">
            <input
              type="text"
              placeholder="بحث باسم الموظف..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full px-4 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 font-bold text-slate-900 bg-slate-50"
            />
          </div>
        </div>

        {showAddForm && (
          <Card className="mb-8 border-t-4 border-t-blue-500 shadow-md">
            <CardHeader>
              <CardTitle className="text-xl text-right">إضافة موظفين لعهد المشروع</CardTitle>
            </CardHeader>
            <CardBody>
              <form onSubmit={handleSubmit} className="space-y-6 text-right" dir="rtl">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">المشروع *</label>
                  <select
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                    className="w-full md:w-1/3 px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 text-slate-900 font-bold bg-white"
                    required
                    disabled={projects.length === 1 && !!user?.siteId}
                  >
                    <option value="">اختر المشروع</option>
                    {projects.map((p: any) => (
                      <option key={p._id} value={p._id}>{p.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-4">
                  {employeesList.map((emp, index) => (
                    <div key={index} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end p-4 bg-slate-50 rounded-xl border border-slate-200">
                      <div className={emp.isOffice ? "md:col-span-12" : "md:col-span-4"}>
                        <label className="block text-sm font-bold text-slate-700 mb-1">
                          {emp.isOffice ? 'اسم المكتب / المخزن / الكيان *' : 'اسم الموظف / أمين المخزن *'}
                        </label>
                        <input
                          type="text"
                          value={emp.name}
                          onChange={(e) => handleEmployeeChange(index, 'name', e.target.value)}
                          className="w-full px-3 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 text-slate-900 font-bold"
                          placeholder={emp.isOffice ? "مثال: المكتب الفني، مخزن المشروع، مخزن قطع الغيار..." : "مثال: أحمد محمود"}
                          required
                        />
                      </div>
                      {!emp.isOffice && (
                        <>
                          <div className="md:col-span-3">
                            <label className="block text-sm font-bold text-slate-700 mb-1">كود الموظف (اختياري)</label>
                            <input
                              type="text"
                              value={emp.employeeCode || ''}
                              onChange={(e) => handleEmployeeChange(index, 'employeeCode', e.target.value)}
                              className="w-full px-3 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 text-slate-900 font-bold font-mono tracking-wide"
                              placeholder="مثال: EMP-001"
                            />
                          </div>
                          <div className="md:col-span-4">
                            <label className="block text-sm font-bold text-slate-700 mb-1">القسم (اختياري)</label>
                            <input
                              type="text"
                              list="departments-list"
                              value={emp.department}
                              onChange={(e) => handleEmployeeChange(index, 'department', e.target.value)}
                              className="w-full px-3 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 text-slate-900 font-bold"
                              placeholder="اختر أو اكتب قسم جديد..."
                            />
                            <datalist id="departments-list">
                              {existingDepartments.map((dept: any, i) => (
                                <option key={i} value={dept} />
                              ))}
                            </datalist>
                          </div>
                        </>
                      )}
                      
                      {/* Is Office Checkbox */}
                      <div className="md:col-span-12 flex items-center gap-2 mt-2">
                        <input 
                          type="checkbox" 
                          checked={emp.isOffice} 
                          onChange={(e) => handleEmployeeChange(index, 'isOffice', e.target.checked)} 
                          id={`isOffice-${index}`}
                          className="w-4 h-4 text-blue-600 rounded border-slate-300"
                        />
                        <label htmlFor={`isOffice-${index}`} className="text-sm font-bold text-slate-700">
                          هذا كيان / مكتب / مخزن (يحتوي على عهدة مشتركة أو أمين مخزن)
                        </label>
                      </div>

                      {/* Members Selection (if isOffice) */}
                      {emp.isOffice && (
                        <div className="md:col-span-12 bg-white p-4 rounded-lg border border-slate-200 mt-2 shadow-sm">
                          <div className="flex justify-between items-center mb-3">
                            <label className="block text-sm font-bold text-slate-700">الأشخاص المخولين بالتوقيع / أمناء المخزن:</label>
                            <input
                              type="text"
                              value={emp.memberSearch || ''}
                              onChange={(e) => handleEmployeeChange(index, 'memberSearch', e.target.value)}
                              placeholder="بحث بالاسم أو القسم..."
                              className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm w-64 focus:ring-2 focus:ring-blue-500"
                            />
                          </div>
                          <div className="flex flex-wrap gap-3 max-h-48 overflow-y-auto p-1">
                            {allEmployees
                              .filter((e: any) => !e.isOffice)
                              .filter((e: any) => !emp.memberSearch || e.name.includes(emp.memberSearch) || (e.department && e.department.includes(emp.memberSearch)))
                              .map((e: any) => (
                              <label key={e._id} className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-full border border-slate-200 cursor-pointer hover:bg-slate-100">
                                <input 
                                  type="checkbox"
                                  checked={emp.members.includes(e._id)}
                                  onChange={(evt) => {
                                    const checked = evt.target.checked;
                                    let newMembers = [...emp.members];
                                    if (checked) newMembers.push(e._id);
                                    else newMembers = newMembers.filter((m: string) => m !== e._id);
                                    handleEmployeeChange(index, 'members', newMembers);
                                  }}
                                />
                                <span className="text-sm font-bold text-slate-800">{e.name}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="md:col-span-12 flex justify-end">
                        {employeesList.length > 1 && (
                          <Button 
                            variant="danger" 
                            type="button" 
                            onClick={() => removeEmployeeRow(index)}
                            className="h-11 flex items-center justify-center gap-2 px-6"
                          >
                            <Trash2 className="w-4 h-4" />
                            حذف هذا الصف
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2 justify-between pt-4 border-t border-slate-200">
                  <Button variant="secondary" type="button" onClick={addEmployeeRow} className="flex items-center gap-2 font-bold">
                    <Plus className="w-4 h-4" />
                    إضافة صف آخر
                  </Button>
                  <div className="flex gap-2">
                    <Button variant="secondary" onClick={() => setShowAddForm(false)}>إلغاء</Button>
                    <Button variant="success" type="submit" disabled={createEmployee.isPending} className="font-bold">
                      {createEmployee.isPending ? 'جاري الحفظ...' : 'حفظ الموظفين'}
                    </Button>
                  </div>
                </div>
              </form>
            </CardBody>
          </Card>
        )}

        <Card>
          <CardBody>
            {employeesLoading ? (
              <div className="flex justify-center items-center py-12">
                <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : employees.length > 0 ? (
              <>
                <Table>
                <TableHead>
                  <TableRow className="text-right" dir="rtl">
                    <TableCell header>المستلم / الجهة</TableCell>
                    <TableCell header>كود الموظف</TableCell>
                    <TableCell header>المشروع</TableCell>
                    <TableCell header>القسم</TableCell>
                    <TableCell header>إجراءات</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {employees.map((emp: any) => (
                    <TableRow key={emp._id} className="text-right" dir="rtl">
                      <TableCell className="font-bold text-slate-900">{emp.name}</TableCell>
                      <TableCell className="font-mono font-bold text-slate-700 text-sm">{emp.employeeCode || <span className="text-slate-300">—</span>}</TableCell>
                      <TableCell className="text-slate-800">
                        {emp.projectIds && emp.projectIds.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {emp.projectIds.map((p: any) => (
                              <span 
                                key={p._id || p} 
                                className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200"
                              >
                                {p.name || (projects.find((pr: any) => pr._id === (p._id || p))?.name) || 'مشروع'}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-slate-800 font-medium">{emp.projectId?.name || 'غير معروف'}</span>
                        )}
                      </TableCell>
                      <TableCell className="text-slate-600">{emp.department || 'غير متوفر'}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Link href={`/employees/${emp._id}`}>
                            <Button variant="primary" className="text-sm py-1.5 px-3 font-bold shadow-sm shadow-blue-500/30">
                              كشف العهدة
                            </Button>
                          </Link>
                          <Button 
                            variant="secondary" 
                            className="text-sm py-1.5 px-2 bg-slate-100 text-slate-600 hover:bg-slate-200"
                            onClick={() => {
                              const pIds = emp.projectIds && emp.projectIds.length > 0 
                                ? emp.projectIds.map((p: any) => p._id || p)
                                : [(emp.projectId && emp.projectId._id) ? emp.projectId._id : (emp.projectId || '')].filter(Boolean);

                              setEditingEmployee({
                                _id: emp._id,
                                name: emp.name,
                                employeeCode: emp.employeeCode || '',
                                department: emp.department || '',
                                projectId: pIds[0] || '',
                                projectIds: pIds,
                                isOffice: emp.isOffice || false,
                                members: emp.members ? emp.members.map((m: any) => m._id || m) : [],
                                memberSearch: '',
                              });
                            }}
                            title="تعديل البيانات"
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="danger" 
                            className="text-sm py-1.5 px-2 bg-red-50 text-red-600 hover:bg-red-100 border-none"
                            onClick={() => setDeletingEmployee(emp)}
                            title="حذف الموظف"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              
              {/* Pagination */}
              {pagination.total > 0 && (
                <div className="mt-6 flex justify-between items-center print:hidden" dir="rtl">
                  <span className="text-slate-700 font-medium">
                    عرض {(page - 1) * 20 + 1} إلى {Math.min(page * 20, pagination.total)} من {pagination.total}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      disabled={page >= pagination.pages}
                      onClick={() => setPage(page + 1)}
                      variant="secondary"
                    >
                      التالي
                    </Button>
                    <span className="px-4 py-2 font-medium text-slate-800">صفحة {page}</span>
                    <Button
                      disabled={page === 1}
                      onClick={() => setPage(page - 1)}
                      variant="secondary"
                    >
                      السابق
                    </Button>
                  </div>
                </div>
              )}
              </>
            ) : (
              <p className="text-slate-600 text-right font-medium">لا يوجد موظفين مسجلين حالياً</p>
            )}
          </CardBody>
        </Card>

        {/* Edit Employee Modal */}
        {editingEmployee && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4" dir="rtl">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
              <div className="flex items-center justify-between p-6 border-b border-slate-100">
                <h3 className="text-xl font-black text-slate-800">تعديل بيانات الموظف</h3>
                <button onClick={() => setEditingEmployee(null)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">
                    {editingEmployee.isOffice ? 'اسم المكتب / المخزن / الكيان *' : 'اسم الموظف / أمين المخزن *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={editingEmployee.name}
                    onChange={(e) => setEditingEmployee({...editingEmployee, name: e.target.value})}
                    className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 font-bold"
                  />
                </div>
                {!editingEmployee.isOffice && (
                  <>
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-1">كود الموظف (اختياري)</label>
                      <input
                        type="text"
                        value={editingEmployee.employeeCode || ''}
                        onChange={(e) => setEditingEmployee({...editingEmployee, employeeCode: e.target.value})}
                        className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 font-bold font-mono tracking-wide"
                        placeholder="مثال: EMP-001"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-1">القسم / الوظيفة (اختياري)</label>
                      <input
                        type="text"
                        list="edit-departments-list"
                        value={editingEmployee.department}
                        onChange={(e) => setEditingEmployee({...editingEmployee, department: e.target.value})}
                        className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 font-bold"
                        placeholder="اختر أو اكتب قسم جديد..."
                      />
                      <datalist id="edit-departments-list">
                        {existingDepartments.map((dept: any, i) => (
                          <option key={i} value={dept} />
                        ))}
                      </datalist>
                    </div>
                  </>
                )}
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">المشاريع التابع لها (يمكن اختيار أكثر من مشروع) *</label>
                  <div className="border border-slate-300 rounded-xl p-3 max-h-44 overflow-y-auto space-y-2 bg-slate-50">
                    {projects.map((proj: any) => {
                      const isSelected = (editingEmployee.projectIds || []).includes(proj._id);
                      return (
                        <label 
                          key={proj._id} 
                          className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors ${
                            isSelected ? 'bg-blue-50 border border-blue-200' : 'hover:bg-white'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              let newPids = [...(editingEmployee.projectIds || [])];
                              if (checked) {
                                newPids.push(proj._id);
                              } else {
                                newPids = newPids.filter((pid: string) => pid !== proj._id);
                              }
                              setEditingEmployee({
                                ...editingEmployee,
                                projectIds: newPids,
                                projectId: newPids[0] || '',
                              });
                            }}
                            className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                          />
                          <span className={`text-sm font-bold ${isSelected ? 'text-blue-900' : 'text-slate-700'}`}>
                            {proj.name}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  {(!editingEmployee.projectIds || editingEmployee.projectIds.length === 0) && (
                    <p className="text-xs text-red-500 mt-1 font-bold">يجب اختيار مشروع واحد على الأقل</p>
                  )}
                </div>

                <div className="flex items-center gap-2 mt-4">
                  <input 
                    type="checkbox" 
                    checked={editingEmployee.isOffice} 
                    onChange={(e) => setEditingEmployee({...editingEmployee, isOffice: e.target.checked})} 
                    id="edit-isOffice"
                    className="w-4 h-4 text-blue-600 rounded border-slate-300"
                  />
                  <label htmlFor="edit-isOffice" className="text-sm font-bold text-slate-700">
                    هذا كيان / مكتب / مخزن (يحتوي على عهدة مشتركة أو أمين مخزن)
                  </label>
                </div>

                {editingEmployee.isOffice && (
                  <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 mt-2 shadow-sm">
                    <div className="flex justify-between items-center mb-3">
                      <label className="block text-sm font-bold text-slate-700">الأشخاص المخولين بالتوقيع / أمناء المخزن:</label>
                      <input
                        type="text"
                        value={editingEmployee.memberSearch || ''}
                        onChange={(e) => setEditingEmployee({...editingEmployee, memberSearch: e.target.value})}
                        placeholder="بحث بالاسم أو القسم..."
                        className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm w-64 focus:ring-2 focus:ring-blue-500 bg-white"
                      />
                    </div>
                    <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto p-1">
                      {allEmployees
                        .filter((e: any) => !e.isOffice)
                        .filter((e: any) => !editingEmployee.memberSearch || e.name.includes(editingEmployee.memberSearch) || (e.department && e.department.includes(editingEmployee.memberSearch)))
                        .map((e: any) => (
                        <label key={e._id} className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-full border border-slate-200 cursor-pointer hover:bg-slate-50">
                          <input 
                            type="checkbox"
                            checked={editingEmployee.members.includes(e._id)}
                            onChange={(evt) => {
                              const checked = evt.target.checked;
                              let newMembers = [...editingEmployee.members];
                              if (checked) newMembers.push(e._id);
                              else newMembers = newMembers.filter((m: string) => m !== e._id);
                              setEditingEmployee({...editingEmployee, members: newMembers});
                            }}
                          />
                          <span className="text-sm font-bold text-slate-800">{e.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                  <Button type="button" variant="secondary" onClick={() => setEditingEmployee(null)}>
                    إلغاء
                  </Button>
                  <Button type="submit" variant="primary" disabled={updateEmployee.isPending}>
                    {updateEmployee.isPending ? 'جاري الحفظ...' : 'حفظ التعديلات'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Delete Employee Confirmation Modal */}
        {deletingEmployee && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4" dir="rtl">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden">
              <div className="flex items-center justify-between p-6 border-b border-slate-100">
                <h3 className="text-xl font-black text-red-600 flex items-center gap-2">
                  <Trash2 className="w-6 h-6" />
                  تأكيد حذف الموظف
                </h3>
                <button onClick={() => setDeletingEmployee(null)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="p-6 space-y-5 text-right">
                <p className="text-slate-800 font-bold text-lg">
                  هل أنت متأكد من رغبتك في حذف الموظف <span className="text-red-600">{deletingEmployee.name}</span>؟
                </p>
                
                <div className="bg-amber-50 border border-amber-200 text-amber-800 p-4 rounded-xl text-sm font-bold leading-relaxed">
                  يرجى تحديد جهة نقل العهد الحالية للموظف (سواء لموظف آخر أو إرجاعها للمخزن) قبل إتمام عملية الحذف.
                </div>

                {deletingEmployeeAssets.length > 0 && (
                  <div className="bg-blue-50 border border-blue-200 p-4 rounded-xl space-y-2">
                    <label className="block text-sm font-bold text-blue-900">
                      نقل كافة العهد إلى مستلم بديل (دفعة واحدة):
                    </label>
                    <select
                      onChange={(e) => {
                        const val = e.target.value;
                        const updated: Record<string, string> = {};
                        deletingEmployeeAssets.forEach((asset: any) => {
                          updated[asset._id] = val;
                        });
                        setReassignments(updated);
                      }}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 font-bold bg-white text-slate-800"
                    >
                      <option value="">-- اختر مستلم بديل لكافة العهد --</option>
                      <option value="stock">إرجاع كافة العهد إلى المخزن</option>
                      {allEmployees
                        .filter((emp: any) => emp._id !== deletingEmployee?._id)
                        .map((emp: any) => (
                          <option key={emp._id} value={emp._id}>
                            {emp.name} {emp.projectId?.name ? `(${emp.projectId.name})` : ''}
                          </option>
                        ))}
                    </select>
                  </div>
                )}

                <div className="mt-4">
                  <h4 className="text-md font-bold text-slate-700 mb-3">العهد الحالية للموظف وتحديد المستلم الجديد:</h4>
                  {deletingEmployeeAssetsLoading ? (
                    <div className="flex justify-center py-6">
                      <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
                    </div>
                  ) : deletingEmployeeAssets.length > 0 ? (
                    <div className="max-h-80 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-200 bg-slate-50">
                      {deletingEmployeeAssets.map((asset: any) => (
                        <div key={asset._id} className="p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-sm">
                          <div className="text-right">
                            <span className="font-bold text-slate-800 block text-base">{asset.name}</span>
                            <span className="text-xs font-mono text-slate-500">ID: {asset.systemId}</span>
                            <span className="bg-slate-200 text-slate-700 px-2 py-0.5 rounded text-xs font-bold inline-block mt-1">
                              {asset.projectId?.name || 'غير معروف'}
                            </span>
                          </div>
                          
                          <div className="flex flex-col gap-1 w-full sm:w-auto">
                            <label className="text-xs font-bold text-slate-500">المستلم الجديد:</label>
                            <select
                              value={reassignments[asset._id] || ''}
                              onChange={(e) => {
                                setReassignments({
                                  ...reassignments,
                                  [asset._id]: e.target.value
                                });
                              }}
                              className="px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white text-slate-800 font-bold focus:ring-2 focus:ring-blue-500 w-full sm:w-64"
                            >
                              <option value="">إرجاع للمخزن (المستودع)</option>
                              {allEmployees
                                .filter((emp: any) => emp._id !== deletingEmployee?._id)
                                .map((emp: any) => (
                                  <option key={emp._id} value={emp._id}>
                                    {emp.name} {emp.projectId?.name ? `(${emp.projectId.name})` : ''}
                                  </option>
                                ))}
                            </select>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500 bg-slate-50 p-6 rounded-xl text-center font-bold">
                      لا توجد أي عهد مسجلة باسم هذا الموظف حالياً.
                    </p>
                  )}
                </div>
              </div>

              <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
                <Button type="button" variant="secondary" onClick={() => setDeletingEmployee(null)} className="font-bold">
                  إلغاء
                </Button>
                <Button 
                  type="button" 
                  variant="danger" 
                  disabled={deleteEmployee.isPending}
                  onClick={async () => {
                    try {
                      const reassignmentArray = Object.entries(reassignments).map(([assetId, toEmployeeId]) => ({
                        assetId,
                        toEmployeeId,
                      }));
                      await deleteEmployee.mutateAsync({
                        id: deletingEmployee._id,
                        reassignments: reassignmentArray,
                      });
                      setDeletingEmployee(null);
                    } catch (error) {
                      console.error('Failed to delete employee:', error);
                      alert('حدث خطأ أثناء حذف الموظف');
                    }
                  }}
                  className="font-bold flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white"
                >
                  {deleteEmployee.isPending ? 'جاري الحفظ والحذف...' : 'تأكيد الحذف والتحويل'}
                </Button>
              </div>
            </div>
          </div>
        )}


      </div>
    </div>
  );
}

export default function EmployeesPage() {
  return (
    <Suspense fallback={<Loading />}>
      <EmployeesContent />
    </Suspense>
  );
}
