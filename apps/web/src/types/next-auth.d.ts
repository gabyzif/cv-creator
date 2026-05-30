import "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      activeProjectId?: string | null;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    activeProjectId?: string | null;
  }
}
