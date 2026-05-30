import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const nextConfigDir = fileURLToPath(new URL(".", import.meta.url));

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.1.136"],
  outputFileTracingRoot: path.join(nextConfigDir, "../../"),
  transpilePackages: ["@cv-upgrader/shared"]
};

export default nextConfig;
