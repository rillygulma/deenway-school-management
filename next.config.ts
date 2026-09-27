import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* existing settings */

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/dkqp55jrr/**",
      },
    ],
  },
};

export default nextConfig;