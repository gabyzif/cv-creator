export type CreditType = "friend_credit" | "paid_credit" | "admin_credit";

export type CreditStatus = "available" | "reserved" | "consumed" | "expired";

export type CreditTransactionType =
  | "project_started"
  | "project_completed"
  | "project_cancelled"
  | "credit_refunded"
  | "future_paid_topup";

export type ProjectAccessType = "free_beta" | "friend_credit" | "future_paid";

export type PaymentStatus = "not_required" | "required_later" | "paid" | "failed";

export type BillableAction =
  | "cv_project"
  | "cv_analysis"
  | "cv_questions"
  | "cv_rewrite"
  | "job_tailoring"
  | "pdf_export"
  | "canva_ready_export"
  | "photo_quality_check"
  | "photo_background_removal"
  | "photo_professional_edit";

export type EstimatedCostCategory = "free" | "low" | "medium" | "high";

export interface FriendCreditsConfig {
  FRIEND_CREDITS_ENABLED: boolean;
  INITIAL_FRIEND_CREDITS: number;
  BILLING_ENABLED: boolean;
  COST_BASED_BILLING_ENABLED: boolean;
  PHOTO_AI_REQUIRES_PAYMENT: boolean;
  TEXT_AI_INCLUDED_IN_FREE_BETA: boolean;
}

export interface FriendCreditBalance {
  totalCredits: number;
  availableCredits: number;
  reservedCredits: number;
  consumedCredits: number;
}

export interface CreditTransaction {
  id: string;
  projectId?: string;
  userId?: string;
  type: CreditTransactionType;
  creditType: CreditType;
  amount: number;
  reason: string;
  createdAt: string;
}

export interface ProjectAccess {
  projectId: string;
  accessType: ProjectAccessType;
  creditReserved: boolean;
  creditConsumed: boolean;
  paymentRequired: boolean;
  paymentStatus: PaymentStatus;
}

export interface ActionCostLabel {
  action: BillableAction;
  label: string;
}

export const FRIEND_CREDITS_CONFIG: FriendCreditsConfig = {
  FRIEND_CREDITS_ENABLED: true,
  INITIAL_FRIEND_CREDITS: 10,
  BILLING_ENABLED: false,
  COST_BASED_BILLING_ENABLED: false,
  PHOTO_AI_REQUIRES_PAYMENT: true,
  TEXT_AI_INCLUDED_IN_FREE_BETA: true
};

export const ACTION_COST_LABELS: Record<BillableAction, string> = {
  cv_project: "Uses 1 free beta spot",
  cv_analysis: "Included in free beta",
  cv_questions: "Included in free beta",
  cv_rewrite: "Included in free beta",
  job_tailoring: "Included in free beta for now",
  pdf_export: "Included in free beta",
  canva_ready_export: "Included in free beta",
  photo_quality_check: "Included",
  photo_background_removal: "Future paid add-on",
  photo_professional_edit: "Future paid add-on / higher AI cost"
};

export const MOCK_CREDIT_TRANSACTIONS: CreditTransaction[] = [
  {
    id: "txn-1",
    projectId: "project-1",
    userId: "user-1",
    type: "project_started",
    creditType: "friend_credit",
    amount: 1,
    reason: "Reserved for Product Marketing CV",
    createdAt: "2026-05-20T10:00:00.000Z"
  },
  {
    id: "txn-2",
    projectId: "project-1",
    userId: "user-1",
    type: "project_completed",
    creditType: "friend_credit",
    amount: 1,
    reason: "Consumed when final CV was exported in mock history",
    createdAt: "2026-05-26T18:45:00.000Z"
  },
  {
    id: "txn-3",
    projectId: "project-2",
    userId: "user-1",
    type: "project_started",
    creditType: "friend_credit",
    amount: 1,
    reason: "Reserved for Operations Lead CV",
    createdAt: "2026-05-24T09:15:00.000Z"
  }
];

export const getFriendCreditBalance = (): FriendCreditBalance => ({
  totalCredits: FRIEND_CREDITS_CONFIG.INITIAL_FRIEND_CREDITS,
  availableCredits: 8,
  reservedCredits: 1,
  consumedCredits: 1
});

export const canStartFreeProject = () => getFriendCreditBalance().availableCredits > 0;

export const reserveFriendCredit = (projectId: string): CreditTransaction => ({
  id: `reserve-${projectId}`,
  projectId,
  userId: "user-1",
  type: "project_started",
  creditType: "friend_credit",
  amount: 1,
  reason: "Reserved for a new CV project",
  createdAt: new Date().toISOString()
});

export const consumeFriendCredit = (projectId: string): CreditTransaction => ({
  id: `consume-${projectId}`,
  projectId,
  userId: "user-1",
  type: "project_completed",
  creditType: "friend_credit",
  amount: 1,
  reason: "Consumed at CV completion or export",
  createdAt: new Date().toISOString()
});

export const refundFriendCredit = (projectId: string): CreditTransaction => ({
  id: `refund-${projectId}`,
  projectId,
  userId: "user-1",
  type: "credit_refunded",
  creditType: "friend_credit",
  amount: 1,
  reason: "Refunded because the unfinished project was cancelled",
  createdAt: new Date().toISOString()
});

export const getProjectAccess = (projectId: string): ProjectAccess => ({
  projectId,
  accessType: "friend_credit",
  creditReserved: true,
  creditConsumed: false,
  paymentRequired: false,
  paymentStatus: "required_later"
});

export const getActionCostLabel = (action: BillableAction): string => ACTION_COST_LABELS[action];
