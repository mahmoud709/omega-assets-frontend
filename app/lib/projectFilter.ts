const STORAGE_KEY = 'activeProjectFilterId';

export const getActiveProjectFilter = () => {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem(STORAGE_KEY) || '';
};

export const saveActiveProjectFilter = (projectId: string) => {
  if (typeof window === 'undefined') return;
  if (projectId) {
    localStorage.setItem(STORAGE_KEY, projectId);
  } else {
    localStorage.removeItem(STORAGE_KEY);
  }
};
