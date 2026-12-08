export type Role = 'OWNER' | 'ADMIN' | 'MANAGER' | 'MEMBER' | 'VIEWER';

export interface User {
  id: string;
  email: string;
  full_name: string | null;
  is_active: boolean;
  is_superuser: boolean;
  created_at: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  created_at: string;
}

export interface Membership {
  id: string;
  user_id: string;
  organization_id: string;
  role: Role;
  created_at: string;
}

export type DocumentStatus = 'UPLOADED' | 'PROCESSING' | 'EMBEDDING' | 'PROCESSED' | 'FAILED';

export interface Document {
  id: string;
  original_filename: string;
  file_type: string;
  file_size: number;
  status: DocumentStatus;
  processing_error: string | null;
  chunk_count: number;
  created_at: string;
  processed_at: string | null;
}

export interface RAGSource {
  document_id: string;
  chunk_id: string;
  filename: string;
  page: number | null;
  chunk_index: number;
  score: number;
  content_snippet?: string;
}

export interface RAGQueryResponse {
  answer: string;
  sources: RAGSource[];
}

export type MessageRole = 'user' | 'assistant' | 'system';
export type MessageStatus = 'pending' | 'streaming' | 'completed' | 'failed' | 'cancelled';

export interface Message {
  id: string;
  conversation_id: string;
  role: MessageRole;
  content: string;
  status: MessageStatus;
  metadata?: {
    sources?: RAGSource[];
    error?: string;
    cancelled?: boolean;
    [key: string]: any;
  } | null;
  created_at: string;
  updated_at?: string | null;
}

export interface Conversation {
  id: string;
  organization_id: string;
  user_id: string | null;
  title: string | null;
  created_at: string;
  updated_at?: string | null;
}

export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'EXPIRED' | 'CANCELLED';

export interface Approval {
  id: string;
  organization_id: string;
  requested_by_user_id: string;
  conversation_id?: string | null;
  message_id?: string | null;
  tool_name: string;
  action_type: string;
  action_arguments: Record<string, any>;
  reason: string;
  status: ApprovalStatus;
  created_at: string;
  updated_at?: string | null;
  expires_at?: string | null;
  approved_by_user_id?: string | null;
  approved_at?: string | null;
  rejection_reason?: string | null;
}

export type WorkflowStatus = 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'ARCHIVED';
export type ExecutionStatus = 'PENDING' | 'RUNNING' | 'WAITING_APPROVAL' | 'PAUSED' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
export type StepExecutionStatus = 'PENDING' | 'RUNNING' | 'WAITING_APPROVAL' | 'COMPLETED' | 'FAILED' | 'SKIPPED' | 'CANCELLED';
export type StepType = 'KNOWLEDGE_SEARCH' | 'CALCULATOR' | 'ORGANIZATION_STATS' | 'DEMO_NOTE' | 'LLM_GENERATION';

export interface WorkflowStep {
  id: string;
  workflow_id: string;
  name: string;
  type: StepType;
  order: number;
  configuration: Record<string, any>;
  input_mapping: Record<string, any>;
  output_key: string;
  timeout_seconds: number;
  retry_count: number;
  requires_approval: boolean;
  condition?: Record<string, any> | null;
}

export interface Workflow {
  id: string;
  organization_id: string;
  name: string;
  description: string;
  status: WorkflowStatus;
  version: number;
  created_by?: string | null;
  created_at: string;
  updated_at?: string | null;
  steps: WorkflowStep[];
}

export interface WorkflowStepExecution {
  id: string;
  execution_id: string;
  step_id: string;
  status: StepExecutionStatus;
  inputs: Record<string, any>;
  outputs: Record<string, any>;
  error?: string | null;
  retry_attempts: number;
  approval_id?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
}

export interface WorkflowExecution {
  id: string;
  workflow_id: string;
  organization_id: string;
  status: ExecutionStatus;
  context_data: Record<string, any>;
  error?: string | null;
  executed_by?: string | null;
  created_at: string;
  started_at?: string | null;
  completed_at?: string | null;
  step_executions: WorkflowStepExecution[];
}

