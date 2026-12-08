// Condições de filtro compartilhadas entre as listas e a exportação CSV,
// para o arquivo trazer exatamente o que a tela mostra (DEF-01).
import type { Prisma } from "@prisma/client";

type Params = { [k: string]: string | undefined };

export function accountWhere(p: Params): Prisma.AccountWhereInput {
  const where: Prisma.AccountWhereInput = {};
  if (p.type) where.type = p.type as Prisma.AccountWhereInput["type"];
  if (p.sector) where.sectorId = p.sector;
  if (p.channel) where.channelId = p.channel;
  if (p.q) {
    const c = { contains: p.q, mode: "insensitive" as const };
    where.OR = [
      { name: c },
      { city: c },
      { vatNumber: c },
      { contacts: { some: { OR: [{ firstName: c }, { lastName: c }, { email: c }] } } },
    ];
  }
  return where;
}

export function opportunityWhere(p: Params): Prisma.OpportunityWhereInput {
  const where: Prisma.OpportunityWhereInput = {};
  if (p.stage === "open") where.stage = { notIn: ["WON", "LOST"] };
  else if (p.stage) where.stage = p.stage as Prisma.OpportunityWhereInput["stage"];
  if (p.priority) where.priority = p.priority as Prisma.OpportunityWhereInput["priority"];
  if (p.owner) where.ownerId = p.owner;
  if (p.category) where.categoryId = p.category;
  if (p.q) where.OR = [{ title: { contains: p.q, mode: "insensitive" } }, { account: { name: { contains: p.q, mode: "insensitive" } } }];
  return where;
}
