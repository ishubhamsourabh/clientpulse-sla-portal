export type Role = 'ADMIN' | 'MANAGER' | 'CLIENT';
export type ProjectStatus = 'ACTIVE' | 'ON_HOLD' | 'COMPLETED';
export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'BREACHED';

export interface OrganizationSummary {
  id: string;
  name: string;
  slug?: string;
  slaTargetHours: number;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  role: Role;
  organizationId: string;
  createdAt: string;
  organization: OrganizationSummary;
}

export interface OrgMember {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface ProjectStats {
  totalTickets: number;
  openTickets: number;
  breachedTickets: number;
  resolvedTickets: number;
}

export interface ProjectItem {
  id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  organizationId: string;
  createdAt: string;
  stats?: ProjectStats;
}

export interface TicketItem {
  id: string;
  title: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  dueAt: string;
  resolvedAt: string | null;
  projectId: string;
  organizationId: string;
  assigneeId: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  project: { id: string; name: string; status: ProjectStatus };
  assignee: OrgMember | null;
  createdBy: OrgMember;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface TicketsResponse {
  data: TicketItem[];
  pagination: PaginationMeta;
}

export interface PriorityBreakdownItem {
  priority: TicketPriority;
  total: number;
  open: number;
  resolved: number;
  breached: number;
}

export interface SlaAnalytics {
  organization: OrganizationSummary | null;
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
  breached: number;
  slaCompliancePercent: number;
  avgResolutionHours: number;
  priorityBreakdown: PriorityBreakdownItem[];
}

export interface AuditLogItem {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  actorId: string;
  organizationId: string;
  metadata: Record<string, unknown>;
  createdAt: string;
  actor: OrgMember;
}
