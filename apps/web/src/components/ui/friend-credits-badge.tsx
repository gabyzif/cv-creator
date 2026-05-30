import { getFriendCreditBalance } from "@cv-upgrader/shared";

export function FriendCreditsBadge() {
  const balance = getFriendCreditBalance();

  return (
    <div className="friend-credits-badge">
      <span className="friend-credits-badge__label">Free beta spots</span>
      <strong className="friend-credits-badge__value">{balance.availableCredits} remaining</strong>
    </div>
  );
}

