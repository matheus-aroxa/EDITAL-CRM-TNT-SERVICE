import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // upload de documentos via server actions (limite padrão é 1 MB; o CRM aceita até 10 MB por arquivo)
  experimental: { serverActions: { bodySizeLimit: "11mb" } },
};

export default nextConfig;
