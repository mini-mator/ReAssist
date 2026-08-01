export interface Project {
  id: string;
  title: string;
  journal: string | null;
  manuscriptText: string;
  aiReport: string;
  checklistUpdates: Record<string, string>;
  customGuideline: any | null; 
  updatedAt: number;
  progress: number;
}
