import { PrismaClient } from "@prisma/client";

// Reaproveita a mesma conexão em desenvolvimento (o hot reload recriaria o cliente a cada mudança)
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
