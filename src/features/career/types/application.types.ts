export const applicationStatuses = [
  'Interested',
  'Preparing',
  'Applied',
  'Assessment',
  'Interview',
  'Offer',
  'Rejected',
  'Withdrawn',
] as const;

export type ApplicationStatus = (typeof applicationStatuses)[number];

export interface JobApplication {
  id: string;
  company: string;
  jobTitle: string;
  country: string;
  city: string;
  employmentType: string;
  jobUrl: string | null;
  companyUrl: string | null;
  salary: number | null;
  currency: string | null;
  status: ApplicationStatus;
  applicationDate: string | null;
  deadline: string | null;
  interviewDate: string | null;
  notes: string;
  resumeReference: string | null;
  createdAt: string;
  updatedAt: string;
}

export type JobApplicationInput = Omit<
  JobApplication,
  'id' | 'createdAt' | 'updatedAt'
>;

export type ApplicationSort = 'updated' | 'applicationDate' | 'deadline';
