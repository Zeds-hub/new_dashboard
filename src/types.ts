export type Role = 'SUPER_ADMIN' | 'OPERATIONS_MANAGER' | 'TEAM_LEAD' | 'EMPLOYEE';

export type TicketStatus = 'OPEN' | 'PENDING' | 'RESOLVED' | 'CLOSED';

export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  status: 'ACTIVE' | 'INACTIVE' | 'AWAY';
  teamId?: string;
  createdAt: string;
  apiKey?: string;
}

export interface Team {
  id: string;
  name: string;
  leaderId?: string;
  leaderName?: string;
}

export interface Ticket {
  id: string;
  freshdeskId: number;
  subject: string;
  description?: string;
  status: TicketStatus;
  priority: TicketPriority;
  groupName?: string;
  assigneeId?: string;
  assigneeName?: string;
  organisation?: string;
  createdTime: string;
  firstResponseDue: string;
  resolutionDue: string;
  firstResponseTime?: string;
  resolutionTime?: string;
  isFirstResponseBreached: boolean;
  isResolutionBreached: boolean;
  isSlaBreached: boolean;
  riskCategory: 'LOW' | 'WARNING' | 'HIGH';
  smartCategory?: string;
  customStatusLabel?: string;
  burnoutSign: boolean;
  customFields?: Record<string, any>;
  customFieldLabels?: Record<string, string>;
}

export interface SlaPolicy {
  id: string;
  priority: TicketPriority;
  firstResponseTargetMinutes: number;
  resolutionTargetMinutes: number;
  isActive: boolean;
}

export interface PerformanceMetric {
  id: string;
  userId: string;
  userName: string;
  date: string;
  ticketsHandled: number;
  totalHandlingMinutes: number;
  avgHandlingMinutes: number;
  slaAdherencePercent: number;
  resolutionRate: number;
  burnoutRiskScore: number;
  productivityScore: number;
  aiSummary?: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: 'BREACH' | 'ALERT' | 'DAILY_SUMMARY' | 'INFO';
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  userId?: string;
  userName: string;
  action: string;
  details: string;
  createdAt: string;
}

export interface FreshdeskConnection {
  id: string;
  domain: string;
  status: 'CONNECTED' | 'FAILED' | 'DISCONNECTED';
  lastSyncedAt?: string;
}
