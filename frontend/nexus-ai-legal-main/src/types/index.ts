export type UserRole = 'lawyer' | 'law_firm_admin' | 'junior_advocate' | 'clerk';

export type CaseStatus = 'active' | 'pending' | 'closed' | 'archived' | 'on_hold' | 'upcoming';

export type CaseType = 'civil' | 'criminal' | 'family' | 'corporate' | 'constitutional' | 'taxation' | 'labor' | 'property' | 'other' | 'labour' | 'tax';

export type AlertPriority = 'low' | 'medium' | 'high' | 'urgent';

export type HearingStatus = 'scheduled' | 'completed' | 'adjourned' | 'cancelled';

export type AlertType = 'hearing' | 'deadline' | 'document' | 'case_update';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  barCouncilNumber?: string;
  firmName?: string;
  phone?: string;
  avatarUrl?: string;
  avatar?: string;
  createdAt: Date;
}

export interface LawSection {
  code: string;
  section: string;
  description?: string;
}

export interface CaseNote {
  id: string;
  content: string;
  createdAt: Date;
  createdBy: string;
  isPrivate: boolean;
}

export interface Hearing {
  id: string;
  caseId?: string;
  userId?: string;
  date: Date;
  hearingDate?: Date;
  time: string;
  court: string;
  judge: string;
  purpose: string;
  notes?: string;
  outcome?: string;
  status: HearingStatus;
  isCompleted?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface Case {
  id: string;
  userId?: string;
  caseNumber: string;
  title: string;
  description?: string;
  clientName: string;
  clientContact?: string;
  clientEmail?: string;
  clientPhone?: string;
  opposingParty?: string;
  opposingCounsel?: string;
  court: string;
  judge?: string;
  caseType: CaseType;
  status: CaseStatus;
  applicableSections?: string[];
  lawSections?: LawSection[];
  filingDate?: Date;
  nextHearingDate?: Date;
  hearings?: Hearing[];
  notes?: CaseNote[] | string;
  assignedTo?: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Document {
  id: string;
  caseId?: string;
  userId?: string;
  name: string;
  filePath?: string;
  url?: string;
  type?: string;
  fileType?: string;
  size?: number;
  fileSize?: number;
  tags?: string[];
  version: number;
  description?: string;
  uploadedBy?: string;
  uploadedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface Alert {
  id: string;
  userId?: string;
  caseId?: string;
  type?: AlertType;
  title: string;
  message: string;
  priority: AlertPriority;
  isRead: boolean;
  date?: Date;
  dueDate?: Date;
  createdAt?: Date;
}

export interface ChatMessage {
  id: string;
  userId?: string;
  caseId?: string;
  role?: 'user' | 'assistant';
  query?: string;
  response?: string;
  content?: string;
  caseContext?: string;
  modelUsed?: string;
  timestamp?: Date;
  createdAt?: Date;
}
