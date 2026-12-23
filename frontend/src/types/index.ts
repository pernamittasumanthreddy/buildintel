export type UserRole =
  | 'super_admin'
  | 'project_manager'
  | 'site_engineer'
  | 'inventory_manager'
  | 'contractor';

export interface User {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  role: UserRole;
  role_display: string;
  organization: number | null;
  organization_name: string;
  phone: string;
  job_title: string;
  avatar_color: string;
  is_active: boolean;
  last_login: string | null;
  created_at: string;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  page: number;
  total_pages: number;
  results: T[];
}

export interface Project {
  id: number;
  code: string;
  name: string;
  location: string;
  city: string;
  description: string;
  project_type: string;
  project_type_display: string;
  status: string;
  status_display: string;
  client_name: string;
  area_sqft: number | string;
  floors: number;
  estimated_duration_days: number;
  start_date: string;
  expected_completion_date: string;
  actual_completion_date: string | null;
  estimated_budget: number | string;
  completion_percent: number | string;
  planned_progress_percent: number | string;
  weather_delay_days: number;
  manager: number | null;
  manager_name: string;
  is_delayed: boolean;
  milestone_count: number;
  task_count: number;
  open_issue_count: number;
  actual_spent: number;
  budget_utilization_percent: number;
}

export interface DashboardData {
  role: UserRole;
  kpis: {
    total_projects: number;
    active_projects: number;
    completed_projects: number;
    delayed_projects: number;
    total_budget: number;
    actual_expenditure: number;
    budget_utilization_percent: number;
    predicted_overruns: number;
    low_stock_alerts: number;
    total_materials: number;
    total_workers: number;
    available_workers: number;
    total_equipment: number;
    avg_equipment_utilization: number;
    open_issues: number;
    pending_tasks: number;
    organizations_count: number;
    users_count: number;
  };
  charts: {
    progress: { name: string; fullName: string; actual: number; planned: number; status: string }[];
    budget_vs_actual: { name: string; fullName: string; budget: number; actual: number }[];
    monthly_expenses: { month: string; amount: number }[];
    category_breakdown: { category: string; amount: number }[];
    material_trends: { month: string; quantity: number; cost: number }[];
    delay_analysis: { name: string; fullName: string; gap: number; weatherDays: number }[];
    equipment_utilization: { name: string; fullName: string; utilization: number; status: string }[];
  };
  low_stock_items: { id: number; name: string; available: number; minimum: number; unit: string }[];
  upcoming_milestones: { id: number; title: string; project_name: string; due_date: string; status: string }[];
  recent_activities: { id: number; title: string; message: string; severity: string; type: string; created_at: string }[];
}

export interface MLPrediction {
  id: number;
  project: number | null;
  project_name: string;
  model_type: string;
  model_type_display: string;
  model_version_tag: string;
  requested_by_name: string;
  input_features: Record<string, any>;
  output_data: Record<string, any>;
  predicted_value: number;
  confidence_score: number;
  risk_level: 'low' | 'medium' | 'high' | 'critical';
  contributing_factors: { factor: string; impact: string; detail: string }[];
  recommendations: string[];
  summary: string;
  created_at: string;
}

export interface MLModelVersion {
  id: number;
  model_type: string;
  model_type_display: string;
  version: string;
  algorithm: string;
  data_source: string;
  training_samples: number;
  metrics: Record<string, any>;
  feature_importance: Record<string, number>;
  limitations: string;
  is_active: boolean;
  created_at: string;
}
