import { Project } from '../types';

const STORAGE_KEY = 'reassist_projects';

export const getProjects = (): Project[] => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error("Failed to load projects from localStorage", e);
    return [];
  }
};

export const getProject = (id: string): Project | undefined => {
  const projects = getProjects();
  return projects.find((p) => p.id === id);
};

export const saveProject = (project: Project): void => {
  try {
    const projects = getProjects();
    const existingIndex = projects.findIndex((p) => p.id === project.id);
    
    if (existingIndex >= 0) {
      projects[existingIndex] = { ...project, updatedAt: Date.now() };
    } else {
      projects.push({ ...project, updatedAt: Date.now() });
    }
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  } catch (e) {
    console.error("Failed to save project", e);
    if (e instanceof DOMException && e.name === 'QuotaExceededError') {
      alert("Local storage is full! ReAssist currently has a 5MB limit. Please delete some old projects from the dashboard to save new work.");
    }
  }
};

export const deleteProject = (id: string): void => {
  try {
    const projects = getProjects();
    const updated = projects.filter((p) => p.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (e) {
    console.error("Failed to delete project", e);
  }
};
