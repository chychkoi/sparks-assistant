export interface BaseResume {
  id: string;
  userId: string;
  originalName: string;
  fileFormat: FileFormat;
  fileSizeBytes: number;
  isActive: boolean;
  parsedContent: ParsedResume | null;
  createdAt: string;
  updatedAt: string;
}

export type FileFormat = 'PDF' | 'DOCX';

export interface ParsedResume {
  contactInfo: ContactInfo;
  summary: string;
  experience: Experience[];
  education: Education[];
  skills: string[] | Record<string, string[]>;
  certifications: string[];
  projects: Project[];
}

export interface ContactInfo {
  name: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  website: string;
}

export interface Experience {
  company: string;
  title: string;
  startDate: string;
  endDate: string;
  location: string;
  bullets: string[];
}

export interface Education {
  institution: string;
  degree: string;
  field: string;
  startDate: string;
  endDate: string;
  gpa: string;
}

export interface Project {
  name: string;
  description: string;
  technologies: string[];
  url: string;
}
