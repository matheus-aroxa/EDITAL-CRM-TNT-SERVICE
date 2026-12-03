import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // upload de documentos via server actions (limite padrão é 1 MB; o CRM aceita até 5 MB por arquivo (escopo 4.9))
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
};

export default nextConfig;
