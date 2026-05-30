import { getActionCostLabel, type BillableAction } from "@cv-upgrader/shared";

export function CostBadge({ action }: { action: BillableAction }) {
  return <span className="cost-badge">{getActionCostLabel(action)}</span>;
}

