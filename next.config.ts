import type { NextConfig } from "next";

// Not `experimental.inlineCss`: it also copies the CSS into the RSC payload, which
// tripled the HTML (19 KB → 65 KB gzipped) and cost ~1 s of LCP on slow mobile.
const nextConfig: NextConfig = {};

export default nextConfig;
