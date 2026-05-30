import type { ReactNode } from "react";

export function BetaNotice({ children }: { children: ReactNode }) {
  return <div className="beta-notice">{children}</div>;
}

