import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The app was called Quotient and lived at quotient-ruby.vercel.app; send old links to the new address.
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "quotient-ruby.vercel.app" }],
        destination: "https://summand.vercel.app/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
