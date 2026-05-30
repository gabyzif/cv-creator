import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AuthProvider } from "../features/auth/auth-provider";
import "../styles/globals.scss";

export const metadata: Metadata = {
  title: "CV Upgrader",
  description: "Upgrade CVs with structured content, polished templates, and future-ready export flows."
};

export default function RootLayout({
  children
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
