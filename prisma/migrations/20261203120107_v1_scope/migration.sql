-- V1: interface somente em italiano (escopo 2.6) e lembrete de follow-up de orçamento (escopo 3.8)

-- Classificações: um único rótulo (o italiano é preservado; o português é descartado)
ALTER TABLE "Lookup" RENAME COLUMN "labelIt" TO "label";
ALTER TABLE "Lookup" DROP COLUMN "labelPt";

-- Preferência de idioma deixa de existir
ALTER TABLE "User" DROP COLUMN "locale";
ALTER TABLE "EmailTemplate" DROP COLUMN "locale";

-- Controle do aviso de follow-up do orçamento enviado
ALTER TABLE "Quote" ADD COLUMN "followUpNotifiedAt" TIMESTAMP(3);
