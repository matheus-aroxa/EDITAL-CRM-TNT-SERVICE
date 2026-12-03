// Dados iniciais: usuários, classificações, modelos e um conjunto de dados de demonstração.
// Rodar com: npm run seed   (apaga e recria tudo — usar só em demonstração/desenvolvimento)
import { PrismaClient, type LookupKind, type OpportunityStage } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();
const day = 86400000;
const at = (days: number, hour = 9) => {
  const d = new Date(Date.now() + days * day);
  d.setHours(hour, 0, 0, 0);
  return d;
};

async function main() {
  // limpeza completa, zerando a numeração dos pedidos e chamados (#1, #2...)
  await db.$executeRawUnsafe(`TRUNCATE "AuditLog","Notification","ChecklistItem","Checklist","ChecklistTemplate","EmailTemplate","Communication","Note","Document","Deadline","Activity","Ticket","QuoteItem","Quote","StageHistory","Opportunity","Asset","Site","Contact","Account","Lookup","User" RESTART IDENTITY CASCADE`);
  await db.$transaction([
    db.auditLog.deleteMany(), db.notification.deleteMany(), db.checklistItem.deleteMany(), db.checklist.deleteMany(),
    db.checklistTemplate.deleteMany(), db.emailTemplate.deleteMany(), db.communication.deleteMany(), db.note.deleteMany(),
    db.document.deleteMany(), db.deadline.deleteMany(), db.activity.deleteMany(), db.ticket.deleteMany(),
    db.quoteItem.deleteMany(), db.quote.deleteMany(), db.stageHistory.deleteMany(), db.opportunity.deleteMany(),
    db.asset.deleteMany(), db.site.deleteMany(), db.contact.deleteMany(), db.account.deleteMany(),
    db.lookup.deleteMany(), db.user.deleteMany(),
  ]);

  const hash = (p: string) => bcrypt.hashSync(p, 10);
  const admin = await db.user.create({ data: { name: "Amministratore", email: "admin@crm.local", passwordHash: hash("Admin123!"), role: "ADMIN" } });
  const sales = await db.user.create({ data: { name: "Giulia Esposito", email: "commerciale@crm.local", passwordHash: hash("Demo123!"), role: "SALES" } });
  const tech = await db.user.create({ data: { name: "Marco Russo", email: "tecnico@crm.local", passwordHash: hash("Demo123!"), role: "TECHNICIAN" } });
  await db.user.create({ data: { name: "Direzione", email: "direzione@crm.local", passwordHash: hash("Demo123!"), role: "VIEWER" } });

  const lookups: Record<LookupKind, [string, string][]> = {
    SECTOR: [["Industria", "Indústria"], ["Agricoltura", "Agricultura"], ["Commercio", "Comércio"], ["Pubblica amministrazione", "Administração pública"], ["Residenziale", "Residencial"], ["Terziario e servizi", "Serviços"]],
    NEED: [["Impianto fotovoltaico", "Sistema fotovoltaico"], ["Efficienza energetica", "Eficiência energética"], ["Diagnosi energetica", "Diagnóstico energético"], ["Valutazione di impatto ambientale", "Avaliação de impacto ambiental"], ["Manutenzione impianti", "Manutenção de instalações"], ["Comunità energetica (CER)", "Comunidade energética"]],
    CHANNEL: [["Sito web", "Site"], ["Passaparola", "Indicação"], ["Partner", "Parceiro"], ["Fiera / evento", "Feira / evento"], ["Social media", "Redes sociais"], ["Contatto diretto", "Contato direto"]],
    REQUEST_CATEGORY: [["Consulenza", "Consultoria"], ["Intervento", "Intervenção"], ["Tecnologia", "Tecnologia"], ["Servizio", "Serviço"]],
    SITE_TYPE: [["Capannone industriale", "Galpão industrial"], ["Abitazione", "Residência"], ["Terreno", "Terreno"], ["Edificio commerciale", "Edifício comercial"], ["Azienda agricola", "Propriedade rural"]],
  };
  const L: Record<string, string[]> = {};
  for (const [kind, items] of Object.entries(lookups)) {
    L[kind] = [];
    for (const [i, [it]] of items.entries()) {
      const l = await db.lookup.create({ data: { kind: kind as LookupKind, label: it, order: i } });
      L[kind].push(l.id);
    }
  }

  // Modelos de e-mail
  await db.emailTemplate.createMany({
    data: [
      { name: "Conferma sopralluogo", subject: "Conferma sopralluogo – {{cliente}}", body: "Gentile {{contatto}},\n\ncon la presente confermiamo il sopralluogo relativo a \"{{opportunita}}\".\n\nRestiamo a disposizione per qualsiasi chiarimento.\n\nCordiali saluti,\n{{utente}}" },
      { name: "Invio offerta", subject: "Offerta – {{opportunita}}", body: "Gentile {{contatto}},\n\nin allegato trasmettiamo la nostra offerta relativa a \"{{opportunita}}\".\n\nCordiali saluti,\n{{utente}}" },
      { name: "Follow-up offerta", subject: "Aggiornamento sulla nostra offerta", body: "Gentile {{contatto}},\n\nle scriviamo per sapere se ha avuto modo di valutare la nostra proposta per \"{{opportunita}}\".\n\nCordiali saluti,\n{{utente}}" },
      { name: "Richiesta documenti", subject: "Richiesta documentazione – {{cliente}}", body: "Gentile {{contatto}},\n\nper procedere abbiamo bisogno della seguente documentazione:\n- \n\nGrazie per la collaborazione.\n{{utente}}" },
      { name: "Promemoria rinnovo", subject: "Promemoria scadenza – {{cliente}}", body: "Gentile {{contatto}},\n\nle ricordiamo che è in scadenza un servizio relativo al vostro impianto. Possiamo fissare un appuntamento?\n\nCordiali saluti,\n{{utente}}" },
    ],
  });

  // Modelos de checklist
  await db.checklistTemplate.createMany({
    data: [
      { name: "Sopralluogo fotovoltaico", items: ["Verifica accessibilità copertura", "Misura superficie disponibile", "Rilievo orientamento e inclinazione", "Verifica ombreggiamenti", "Foto quadro elettrico", "Raccolta bollette ultimi 12 mesi", "Verifica punto di connessione"] },
      { name: "Manutenzione periodica impianto", items: ["Ispezione visiva moduli", "Pulizia moduli", "Verifica inverter e log errori", "Controllo serraggi", "Prova isolamento", "Report fotografico"] },
      { name: "Documentazione per offerta", items: ["Visura camerale", "Bollette energetiche", "Planimetria", "Dati catastali", "Documento identità legale rappresentante"] },
    ],
  });

  // Cadastros de demonstração (empresas fictícias)
  const accounts = [
    { type: "CUSTOMER", name: "Agricola San Vito S.r.l.", city: "Avellino", province: "AV", sector: 1, need: 0, channel: 1, vat: "IT01234560641" },
    { type: "CUSTOMER", name: "Metalmeccanica Irpina S.p.A.", city: "Nola", province: "NA", sector: 0, need: 1, channel: 3, vat: "IT07654320633" },
    { type: "PROSPECT", name: "Hotel Belvedere Amalfi", city: "Amalfi", province: "SA", sector: 5, need: 0, channel: 0, vat: "IT05555550655" },
    { type: "PROSPECT", name: "Comune di Montoro", city: "Montoro", province: "AV", sector: 3, need: 5, channel: 5, vat: null },
    { type: "CUSTOMER", name: "Supermercati Vesuvio S.r.l.", city: "Pompei", province: "NA", sector: 2, need: 2, channel: 2, vat: "IT09876540638" },
    { type: "PARTNER", name: "Installazioni Sud Impianti", city: "Caserta", province: "CE", sector: 0, need: 4, channel: 5, vat: "IT03333330612" },
    { type: "PROSPECT", name: "Cantina Taurasi Antica", city: "Taurasi", province: "AV", sector: 1, need: 3, channel: 4, vat: "IT02222220648" },
    { type: "PROSPECT", name: "Rossi Mario", city: "Salerno", province: "SA", sector: 4, need: 0, channel: 0, vat: null },
  ] as const;

  const contactsNames = [["Antonio", "De Luca", "Titolare"], ["Francesca", "Romano", "Responsabile acquisti"], ["Luca", "Ferrara", "Direttore"], ["Anna", "Gallo", "Ufficio tecnico"], ["Paolo", "Conti", "Energy manager"], ["Chiara", "Marino", "Amministrazione"], ["Giuseppe", "Greco", "Enologo"], ["Mario", "Rossi", "Proprietario"]];
  const siteTypes = [4, 0, 3, 3, 3, 0, 4, 1];

  const created = [];
  for (const [i, a] of accounts.entries()) {
    const acc = await db.account.create({
      data: {
        type: a.type, name: a.name, legalName: a.name, vatNumber: a.vat, city: a.city, province: a.province, country: "IT",
        email: `info@${a.name.toLowerCase().replace(/[^a-z]/g, "").slice(0, 14)}.it`, phone: `+39 08${i}5 ${100000 + i * 7311}`,
        address: `Via Roma ${10 + i * 3}`, postalCode: `8${3000 + i * 11}`,
        sectorId: L.SECTOR[a.sector], needId: L.NEED[a.need], channelId: L.CHANNEL[a.channel], ownerId: sales.id,
        contacts: { create: { firstName: contactsNames[i][0], lastName: contactsNames[i][1], jobTitle: contactsNames[i][2], email: `${contactsNames[i][0].toLowerCase()}.${contactsNames[i][1].toLowerCase().replace(/\s/g, "")}@example.it`, phone: `+39 33${i} 55${i}0${i}${i}1`, isPrimary: true } },
        sites: { create: { name: i === 3 ? "Scuola elementare comunale" : `Sede ${a.city}`, address: `Via Roma ${10 + i * 3}`, city: a.city, province: a.province, siteTypeId: L.SITE_TYPE[siteTypes[i]] } },
      },
      include: { contacts: true, sites: true },
    });
    created.push(acc);
  }

  // Instalações dos clientes
  const [sanVito, metal, hotel, comune, superm, , cantina, rossi] = created;
  const asset1 = await db.asset.create({ data: { accountId: sanVito.id, siteId: sanVito.sites[0].id, name: "Impianto FV copertura stalla", category: "Fotovoltaico", brandModel: "SunPower Maxeon 6 / Fronius Tauro", powerKw: 99.6, installedAt: at(-420), warrantyUntil: at(3230) } });
  const asset2 = await db.asset.create({ data: { accountId: metal.id, siteId: metal.sites[0].id, name: "Impianto FV capannone A", category: "Fotovoltaico", brandModel: "JA Solar / Huawei SUN2000", powerKw: 250, installedAt: at(-700), warrantyUntil: at(2950) } });
  await db.asset.create({ data: { accountId: superm.id, siteId: superm.sites[0].id, name: "Relamping LED punto vendita", category: "Efficienza energetica", brandModel: "Philips CoreLine", installedAt: at(-200) } });

  // Oportunidades em várias fases
  const opps: { acc: (typeof created)[number]; title: string; stage: OpportunityStage; value: number; prio: "LOW" | "MEDIUM" | "HIGH" | "URGENT"; cat: number; ageDays: number }[] = [
    { acc: hotel, title: "Impianto fotovoltaico 60 kW con accumulo", stage: "PROPOSAL", value: 78000, prio: "HIGH", cat: 2, ageDays: 20 },
    { acc: comune, title: "Studio di fattibilità comunità energetica", stage: "QUALIFIED", value: 15000, prio: "MEDIUM", cat: 0, ageDays: 8 },
    { acc: cantina, title: "Diagnosi energetica cantina", stage: "INSPECTION", value: 6500, prio: "MEDIUM", cat: 0, ageDays: 12 },
    { acc: rossi, title: "FV residenziale 6 kW", stage: "NEW", value: 9800, prio: "LOW", cat: 2, ageDays: 1 },
    { acc: superm, title: "Ampliamento impianto FV punto vendita Pompei", stage: "NEGOTIATION", value: 64000, prio: "HIGH", cat: 2, ageDays: 35 },
    { acc: metal, title: "Ampliamento FV capannone B 150 kW", stage: "WON", value: 142000, prio: "HIGH", cat: 1, ageDays: 60 },
    { acc: sanVito, title: "Valutazione impatto ambientale biodigestore", stage: "LOST", value: 22000, prio: "MEDIUM", cat: 0, ageDays: 75 },
    { acc: metal, title: "Contratto manutenzione triennale", stage: "DATA_COLLECTION", value: 18000, prio: "MEDIUM", cat: 3, ageDays: 15 },
  ];
  const order: OpportunityStage[] = ["NEW", "QUALIFIED", "INSPECTION", "DATA_COLLECTION", "PROPOSAL", "NEGOTIATION", "WON"];
  for (const o of opps) {
    const createdAt = at(-o.ageDays);
    const path = o.stage === "LOST" ? ["NEW", "QUALIFIED", "INSPECTION", "PROPOSAL", "LOST"] as OpportunityStage[] : order.slice(0, order.indexOf(o.stage) + 1);
    const step = o.ageDays / Math.max(path.length, 1);
    const opp = await db.opportunity.create({
      data: {
        title: o.title, accountId: o.acc.id, contactId: o.acc.contacts[0].id, siteId: o.acc.sites[0].id, stage: o.stage, priority: o.prio,
        estimatedValue: o.value, probability: o.stage === "WON" ? 100 : o.stage === "LOST" ? 0 : 20 + order.indexOf(o.stage) * 12,
        categoryId: L.REQUEST_CATEGORY[o.cat], ownerId: sales.id, createdAt, expectedCloseDate: at(30 - o.ageDays / 3),
        closedAt: o.stage === "WON" || o.stage === "LOST" ? at(-3) : null, lostReason: o.stage === "LOST" ? "Budget non disponibile" : null,
        stageChangedAt: at(-Math.round(step)),
        description: "Richiesta ricevuta dal cliente. Valutare fattibilità tecnica ed economica.",
        stageHistory: { create: path.map((s, i) => ({ fromStage: i === 0 ? null : path[i - 1], toStage: s, changedById: sales.id, changedAt: new Date(createdAt.getTime() + i * step * day) })) },
      },
    });
    if (["PROPOSAL", "NEGOTIATION", "WON", "LOST"].includes(o.stage)) {
      const versions = o.stage === "NEGOTIATION" || o.stage === "WON" ? 2 : 1;
      for (let v = 1; v <= versions; v++) {
        const factor = v === versions ? 1 : 1.08;
        const items = [
          { description: "Fornitura moduli e inverter", quantity: 1, unitPrice: Math.round(o.value * 0.6 * factor) },
          { description: "Installazione e cablaggio", quantity: 1, unitPrice: Math.round(o.value * 0.3 * factor) },
          { description: "Progettazione e pratiche", quantity: 1, unitPrice: Math.round(o.value * 0.1 * factor) },
        ];
        const total = items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
        const last = v === versions;
        await db.quote.create({
          data: {
            opportunityId: opp.id, number: `OFF-2026-${String(opp.code).padStart(3, "0")}`, version: v, title: o.title, total,
            status: !last ? "SUPERSEDED" : o.stage === "WON" ? "ACCEPTED" : o.stage === "LOST" ? "REJECTED" : o.stage === "PROPOSAL" ? "DRAFT" : "SENT",
            sentAt: o.stage === "PROPOSAL" && last ? null : at(-o.ageDays / 2), validUntil: at(30), createdById: sales.id,
            items: { create: items.map((it, i) => ({ ...it, order: i })) },
          },
        });
      }
    }
    if (o.stage === "INSPECTION") {
      await db.activity.create({ data: { type: "INSPECTION", title: `Sopralluogo – ${o.acc.name}`, startAt: at(2, 10), endAt: at(2, 12), assignedToId: tech.id, accountId: o.acc.id, siteId: o.acc.sites[0].id, opportunityId: opp.id } });
    }
  }

  // Agenda
  await db.activity.createMany({
    data: [
      { type: "CALL", title: "Chiamata follow-up offerta hotel", startAt: at(1, 11), assignedToId: sales.id, accountId: hotel.id },
      { type: "CHECK", title: "Verifica produzione impianto", startAt: at(3, 9), endAt: at(3, 11), assignedToId: tech.id, accountId: sanVito.id, siteId: sanVito.sites[0].id },
      { type: "MEETING", title: "Riunione con ufficio tecnico comunale", startAt: at(4, 15), assignedToId: sales.id, accountId: comune.id },
      { type: "INTERVENTION", title: "Avvio cantiere capannone B", startAt: at(6, 8), endAt: at(6, 17), assignedToId: tech.id, accountId: metal.id, siteId: metal.sites[0].id },
      { type: "INSPECTION", title: "Sopralluogo hotel – rilievo copertura", startAt: at(-10, 10), status: "DONE", outcome: "Copertura idonea, 420 m² disponibili", assignedToId: tech.id, accountId: hotel.id, siteId: hotel.sites[0].id, data: { consumptionKwh: 185000, availableAreaM2: 420, roofType: "Piana", orientation: "Sud", existingSystems: "Nessuno" } },
    ],
  });

  // Pós-venda
  await db.ticket.create({ data: { title: "Inverter in errore", description: "Il cliente segnala errore di isolamento sull'inverter 2.", type: "ASSISTANCE", priority: "HIGH", status: "IN_PROGRESS", accountId: sanVito.id, siteId: sanVito.sites[0].id, assetId: asset1.id, assignedToId: tech.id } });
  await db.ticket.create({ data: { title: "Richiesta certificato di conformità", type: "DOCUMENT_REQUEST", priority: "MEDIUM", status: "OPEN", accountId: metal.id, assignedToId: sales.id } });
  await db.ticket.create({ data: { title: "Manutenzione annuale", type: "MAINTENANCE", status: "RESOLVED", resolution: "Pulizia moduli e verifica completata", resolvedAt: at(-5), createdAt: at(-12), accountId: metal.id, assetId: asset2.id, assignedToId: tech.id } });

  // Prazos
  await db.deadline.createMany({
    data: [
      { title: "Manutenzione annuale impianto FV", type: "CHECK", dueDate: at(12), remindDaysBefore: 15, recurrenceMonths: 12, accountId: sanVito.id, assetId: asset1.id, assignedToId: tech.id },
      { title: "Rinnovo contratto assistenza", type: "RENEWAL", dueDate: at(25), remindDaysBefore: 30, accountId: metal.id, assignedToId: sales.id },
      { title: "Invio documentazione GSE", type: "DOCUMENT", dueDate: at(-2), remindDaysBefore: 7, accountId: superm.id, assignedToId: sales.id },
      { title: "Ricontatto prospect cantina", type: "RECALL", dueDate: at(5), remindDaysBefore: 3, accountId: cantina.id, assignedToId: sales.id },
    ],
  });

  // Notas e comunicações
  await db.note.create({ data: { body: "Il cliente è interessato anche a una colonnina di ricarica.", accountId: hotel.id, authorId: sales.id } });
  await db.communication.createMany({
    data: [
      { type: "EMAIL", direction: "INBOUND", subject: "Richiesta preventivo fotovoltaico", body: "Buongiorno, vorremmo un preventivo...", accountId: hotel.id, contactId: hotel.contacts[0].id, userId: sales.id, at: at(-20) },
      { type: "CALL", direction: "OUTBOUND", subject: "Telefonata di qualificazione", body: "Confermato interesse, budget indicativo 80k.", accountId: hotel.id, contactId: hotel.contacts[0].id, userId: sales.id, at: at(-18) },
    ],
  });

  console.log("Seed concluído. Login: admin@crm.local / Admin123!");
  void admin;
}

main().finally(() => db.$disconnect());
