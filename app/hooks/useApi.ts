'use client';

import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { api } from '../lib/api';

export const useAssets = (
  projectId?: string,
  categoryId?: string,
  search?: string,
  condition?: string,
  assignment?: string,
  custodianId?: string,
  ids?: string[],
  page = 1,
  limit = 20,
  enabled = true
) => {
  return useQuery({
    queryKey: ['assets', projectId, categoryId, search, condition, assignment, custodianId, ids?.join(','), page, limit],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (projectId) params.append('projectId', projectId);
      if (categoryId) params.append('categoryId', categoryId);
      if (search) params.append('search', search);
      if (condition) params.append('condition', condition);
      if (assignment) params.append('assignment', assignment);
      if (custodianId) params.append('custodianId', custodianId);
      if (ids && ids.length > 0) params.append('ids', ids.join(','));
      params.append('page', String(page));
      params.append('limit', String(limit));
      const response = await api.get(`/assets?${params}`);
      return response.data;
    },
    placeholderData: keepPreviousData,
    enabled,
  });
};

export const useAsset = (id: string) => {
  return useQuery({
    queryKey: ['asset', id],
    queryFn: async () => {
      const response = await api.get(`/assets/${id}`);
      return response.data;
    },
    enabled: !!id,
  });
};

export const useCreateAsset = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const response = await api.post('/assets', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assets'] });
    },
  });
};

export const useBulkCreateAssets = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (assets: any[]) => {
      const response = await api.post('/assets/bulk', { assets });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assets'] });
    },
  });
};

export const useReconcilePreview = () => {
  return useMutation({
    mutationFn: async ({ projectId, assets }: { projectId: string; assets: any[] }) => {
      const response = await api.post('/assets/reconcile-preview', { projectId, assets });
      return response.data;
    },
  });
};

export const useReconcileApply = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { projectId: string; selectedCategoryId?: string; newItems?: any[]; modifiedItems?: any[]; deactivateAssetIds?: string[] }) => {
      const response = await api.post('/assets/reconcile-apply', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assets'] });
    },
  });
};

export const useUpdateAsset = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const response = await api.put(`/assets/${id}`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assets'] });
    },
  });
};

export const useDeleteAsset = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/assets/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assets'] });
    },
  });
};

export const useBulkDeleteAssets = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (ids: string[]) => {
      const response = await api.post('/assets/bulk-delete', { ids });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assets'] });
    },
  });
};

export const useBulkUpdateCategoryAssets = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ ids, categoryId }: { ids: string[]; categoryId: string }) => {
      const response = await api.post('/assets/bulk-update-category', { ids, categoryId });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assets'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });
};

export const useReorderAssets = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (items: any[]) => {
      try {
        const response = await api.post('/assets/reorder', { items });
        return response.data;
      } catch (err: any) {
        if (err?.response?.status === 404) {
          const response = await api.put('/assets/reorder', { items });
          return response.data;
        }
        throw err;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assets'] });
    },
  });
};

export const useDuplicateAssets = (enabled = false) => {
  return useQuery({
    queryKey: ['assets', 'duplicates'],
    queryFn: async () => {
      const response = await api.get('/assets/duplicates');
      return response.data;
    },
    enabled,
  });
};



export const useProjects = (page = 1, limit = 20) => {
  return useQuery({
    queryKey: ['projects', page, limit],
    queryFn: async () => {
      const response = await api.get(`/projects?page=${page}&limit=${limit}`);
      return response.data;
    },
  });
};

export const useAllProjects = () => {
  return useQuery({
    queryKey: ['projects-all'],
    queryFn: async () => {
      const response = await api.get('/projects/names');
      return response.data;
    },
    staleTime: 30_000,
  });
};

export const useProject = (id: string) => {
  return useQuery({
    queryKey: ['project', id],
    queryFn: async () => {
      const response = await api.get(`/projects/${id}`);
      return response.data;
    },
    enabled: !!id,
  });
};

export const useCreateProject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const response = await api.post('/projects', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
};

export const useDeleteProject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/projects/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
};

export const useUpdateEmployee = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const response = await api.put(`/employees/${id}`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      queryClient.invalidateQueries({ queryKey: ['employee'] });
    },
  });
};

export const useCategories = (projectId?: string) => {
  return useQuery({
    queryKey: ['categories', projectId],
    queryFn: async () => {
      const params = projectId ? `?projectId=${projectId}` : '';
      const response = await api.get(`/categories${params}`);
      return response.data;
    },
  });
};

export const useCreateCategory = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const response = await api.post('/categories', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });
};

export const useUpdateCategory = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const response = await api.put(`/categories/${id}`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });
};

export const useDeleteCategory = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const response = await api.delete(`/categories/${id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });
};

export const useCustodyHistory = (assetId?: string, page = 1, limit = 50) => {
  return useQuery({
    queryKey: ['custody', assetId || 'all', page, limit],
    queryFn: async () => {
      const id = assetId || 'all';
      const response = await api.get(`/custody/history/${id}?page=${page}&limit=${limit}`);
      return response.data;
    },
    enabled: true,
  });
};

export const useTransferCustody = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const response = await api.post('/custody/transfer', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assets'] });
      queryClient.invalidateQueries({ queryKey: ['custody'] });
      queryClient.invalidateQueries({ queryKey: ['employees'] });
    },
  });
};

export const useBulkTransferCustody = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { assetIds: string[]; toProjectId?: string; toUserName?: string; toUserId?: string; notes?: string }) => {
      const response = await api.post('/custody/bulk-transfer', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assets'] });
      queryClient.invalidateQueries({ queryKey: ['custody'] });
      queryClient.invalidateQueries({ queryKey: ['employees'] });
    },
  });
};


export const useWithdrawAsset = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ assetId, quantity, reason }: { assetId: string; quantity: number; reason: string }) => {
      const response = await api.post(`/custody/withdraw/${assetId}`, { quantity, reason });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assets'] });
      queryClient.invalidateQueries({ queryKey: ['asset'] });
      queryClient.invalidateQueries({ queryKey: ['custody'] });
    },
  });
};

export const useReportIssue = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const response = await api.post('/maintenance/report', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['asset'] });
      queryClient.invalidateQueries({ queryKey: ['assets'] });
      queryClient.invalidateQueries({ queryKey: ['maintenance'] });
    },
  });
};

export const useMaintenanceTasks = (assetId?: string, status?: string) => {
  return useQuery({
    queryKey: ['maintenance', assetId, status],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (assetId) params.append('assetId', assetId);
      if (status) params.append('status', status);
      const response = await api.get(`/maintenance?${params}`);
      return response.data;
    },
    enabled: assetId !== 'SKIP',
  });
};

export const useUpdateMaintenanceStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const response = await api.put(`/maintenance/${id}`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance'] });
      queryClient.invalidateQueries({ queryKey: ['asset'] });
      queryClient.invalidateQueries({ queryKey: ['assets'] });
    },
  });
};

export const useDeleteMaintenanceTask = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const response = await api.delete(`/maintenance/${id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance'] });
      queryClient.invalidateQueries({ queryKey: ['asset'] });
      queryClient.invalidateQueries({ queryKey: ['assets'] });
    },
  });
};


export const useDueMaintenance = () => {
  return useQuery({
    queryKey: ['maintenance-due'],
    queryFn: async () => {
      const response = await api.get('/maintenance/due');
      return response.data;
    },
  });
};

export const useInventoryReport = (projectId: string) => {
  return useQuery({
    queryKey: ['report-inventory', projectId],
    queryFn: async () => {
      const response = await api.get(`/reports/inventory/${projectId}`);
      return response.data;
    },
    enabled: !!projectId,
  });
};

export const useFinancialReport = (projectId?: string) => {
  return useQuery({
    queryKey: ['report-financial', projectId],
    queryFn: async () => {
      const params = projectId ? `?projectId=${projectId}` : '';
      const response = await api.get(`/reports/valuation${params}`);
      return response.data;
    },
  });
};

export const useDashboardStats = () => {
  return useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => {
      const response = await api.get('/reports/dashboard-stats');
      return response.data;
    },
  });
};

export const useMaintenanceStats = () => {
  return useQuery({
    queryKey: ['maintenance-stats'],
    queryFn: async () => {
      const response = await api.get('/reports/maintenance-stats');
      return response.data;
    },
  });
};

export const useUsers = () => {
  return useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const response = await api.get('/users');
      return response.data;
    },
  });
};

export const useCreateUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const response = await api.post('/users', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
};

export const useUpdateUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const response = await api.put(`/users/${id}`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
};

export const useDeleteUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const response = await api.delete(`/users/${id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
};

export const useEmployee = (id: string) => {
  return useQuery({
    queryKey: ['employee', id],
    queryFn: async () => {
      const response = await api.get(`/employees/${id}`);
      return response.data;
    },
    enabled: !!id,
  });
};

export const useEmployees = (projectId?: string, search?: string, page = 1, limit = 20) => {
  return useQuery({
    queryKey: ['employees', projectId, search, page, limit],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (projectId) params.append('projectId', projectId);
      if (search) params.append('search', search);
      params.append('page', String(page));
      params.append('limit', String(limit));
      
      const response = await api.get(`/employees?${params}`);
      return response.data;
    },
  });
};

export const useAllEmployees = (projectId?: string) => {
  return useQuery({
    queryKey: ['all-employees', projectId],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (projectId) params.append('projectId', projectId);
      params.append('limit', '1000'); // large limit to get all
      const response = await api.get(`/employees?${params}`);
      return response.data;
    },
  });
};

export const useCreateEmployee = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const response = await api.post('/employees', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
    },
  });
};

export const useDeleteEmployee = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, reassignments }: { id: string; reassignments?: any[] }) => {
      const response = await api.delete(`/employees/${id}`, { data: { reassignments } });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      queryClient.invalidateQueries({ queryKey: ['all-employees'] });
    },
  });
};

export const useTransactions = (projectId?: string, type?: string, status?: string, page = 1, limit = 20, enabled = true) => {
  return useQuery({
    queryKey: ['transactions', projectId, type, status, page, limit],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (projectId) params.append('projectId', projectId);
      if (type) params.append('type', type);
      if (status) params.append('status', status);
      params.append('page', String(page));
      params.append('limit', String(limit));
      const response = await api.get(`/transactions?${params}`);
      return response.data;
    },
    enabled,
  });
};

export const useTransaction = (id: string) => {
  return useQuery({
    queryKey: ['transaction', id],
    queryFn: async () => {
      const response = await api.get(`/transactions/${id}`);
      return response.data;
    },
    enabled: !!id,
  });
};

export const useCreateSupplyOrder = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const response = await api.post('/transactions/supply', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['assets'] });
      queryClient.invalidateQueries({ queryKey: ['custody'] });
    },
  });
};

export const useCreateIssueOrder = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const response = await api.post('/transactions/issue', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['assets'] });
      queryClient.invalidateQueries({ queryKey: ['custody'] });
    },
  });
};

export const useCreateTransferOrder = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const response = await api.post('/transactions/transfer', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['assets'] });
      queryClient.invalidateQueries({ queryKey: ['custody'] });
    },
  });
};

export const useApproveTransfer = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const response = await api.put(`/transactions/transfer/${id}/approve`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['assets'] });
      queryClient.invalidateQueries({ queryKey: ['custody'] });
      queryClient.invalidateQueries({ queryKey: ['pending-transfers'] });
    },
  });
};

export const useRejectTransfer = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const response = await api.put(`/transactions/transfer/${id}/reject`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['assets'] });
      queryClient.invalidateQueries({ queryKey: ['custody'] });
      queryClient.invalidateQueries({ queryKey: ['pending-transfers'] });
    },
  });
};
