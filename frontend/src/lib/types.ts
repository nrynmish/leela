export type ProjectStatus = "active" | "paused" | "done";

export type Priority = "low" | "medium" | "high" | "urgent";

export type TicketStatus =
  | "backlog"
  | "todo"
  | "in-progress"
  | "review"
  | "done";

export type Project = {
  id: number;
  name: string;
  objective: string;
  description: string;
  status: ProjectStatus;
  deadline: string | null;
  created_by: number;
  created_at: string;
  updated_at: string;
};

export type ProjectCreate = {
  name: string;
  objective: string;
  description: string;
  deadline?: string | null;
};

export type ProjectUpdate = Partial<ProjectCreate> & {
  status?: ProjectStatus;
};

export type TicketAssignee = {
  id: number;
  name: string;
  initials: string;
};

export type TicketDeadlineHistory = {
  id: number;
  ticket_id: number;
  previous_deadline: string | null;
  new_deadline: string | null;
  changed_by: number | null;
  changed_at: string;
  reason: string | null;
};

/** "individual": one ticket per assignee. "common": one shared ticket. */
export type AssignmentMode = "individual" | "common";

export type Ticket = {
  id: number;
  key: string;
  title: string;
  summary: string;
  status: TicketStatus;
  priority: Priority;
  labels: string[];
  project_id: number;
  assignee: TicketAssignee | null;
  assignees: TicketAssignee[];
  deadline: string | null;
  drive_link_required: boolean;
  drive_link: string | null;
  submitted_by: number | null;
  submitted_at: string | null;
  review_feedback: string | null;
  deadline_history: TicketDeadlineHistory[];
  created_by: number;
  created_at: string;
  updated_at: string;
};

export type TicketCreate = {
  title: string;
  summary: string;
  status: TicketStatus;
  priority: Priority;
  labels: string[];
  project_id: number;
  assignee_id: number | null;
  assignee_ids?: number[];
  assignment_mode?: AssignmentMode;
  /** ISO timestamp, or null for no deadline. */
  deadline?: string | null;
  drive_link_required?: boolean;
};

export type TicketUpdate = Partial<
  Omit<TicketCreate, "assignee_ids" | "assignment_mode">
> & {
  reason?: string | null;
};

export type BulkTicketCreateResponse = {
  created_count: number;
  assignment_mode: AssignmentMode;
  tickets: Ticket[];
};
