export interface JobPost {
  id: string;
  title: string;
  company: string;
  description: string;
  url: string | null;
  source: JobSource;
  createdAt: string;
}

export type JobSource = 'INDEED' | 'GLASSDOOR' | 'WELLFOUND' | 'MANUAL';
