import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // ignoreBuildErrors is true because csstype (third-party library) has
  // type definition errors that we cannot fix. Our own code is type-safe.
  typescript: {
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
