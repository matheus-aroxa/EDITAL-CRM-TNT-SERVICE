# CRM Tecnico-Commerciale

Piattaforma web per la gestione delle relazioni tecnico-commerciali, dei sopralluoghi e del post-vendita.
Interfaccia in **italiano**. Identità visiva TNT Service.

## Moduli

| Fase | Modulo | Percorso |
|---|---|---|
| 1 | Anagrafiche (clienti, prospect, partner, contatti, siti di intervento, impianti) e Customer 360 | `/accounts` |
| 1 | Dashboard con opportunità attive, attività pianificate, richieste, scadenze e indicatori | `/` |
| 2 | Richieste e opportunità con responsabile e priorità | `/opportunities` |
| 2 | Pipeline kanban (richiesta → qualificata → sopralluogo → raccolta dati → offerta → negoziazione → esito) | `/pipeline` |
| 2 | Offerte con versioni, voci e stampa PDF | `/quotes/[id]` |
| 3 | Agenda operativa (settimana/elenco) con dati di sopralluogo e checklist | `/agenda` |
| 3 | Post-vendita (assistenza, manutenzione, garanzia, richieste documentali) | `/tickets` |
| 3 | Fascicolo: cronologia unificata per cliente e opportunità | scheda cliente → Cronologia |
| 4 | Archivio documentale (offerte, verbali, schede tecniche, documenti di sopralluogo) | `/documents` |
| 4 | Scadenze con avviso anticipato e ricorrenza, notifiche interne, modelli e-mail (aperti nel programma di posta dell'utente), checklist | `/deadlines`, `/settings` |
| 5 | Report (pipeline, conversioni, offerte, attività, tempi per fase, scadenze, post-vendita) | `/reports` |
| 5 | Ruoli, controllo accessi, registro attività (audit), esportazione dati GDPR | `/settings`, `/audit` |

## Stack

- Next.js 15 (App Router, Server Actions) + TypeScript + Tailwind CSS 4
- PostgreSQL + Prisma ORM
- Sessione con JWT firmato in cookie httpOnly; password con bcrypt
- Nessun servizio esterno: documenti salvati nel database (max 5 MB per file), nessun server e-mail

## Avvio in locale

```bash
npm install
cp .env.example .env        # configurare DATABASE_URL e AUTH_SECRET
npx prisma migrate deploy   # crea le tabelle
npm run seed                # dati demo (ATTENZIONE: cancella i dati esistenti)
npm run dev                 # http://localhost:3000
```

Utenti demo: `admin@crm.local / Admin123!` (amministratore) · `commerciale@crm.local`, `tecnico@crm.local`, `direzione@crm.local` / `Demo123!`

## Variabili d'ambiente

| Variabile | Obbligatoria | Descrizione |
|---|---|---|
| `DATABASE_URL` | sì | Stringa di connessione PostgreSQL |
| `AUTH_SECRET` | sì | Segreto casuale (min. 32 caratteri) per firmare le sessioni |
| `FOLLOWUP_DAYS` | no | Giorni dopo l'invio di un'offerta senza risposta prima dell'avviso di follow-up (predefinito 7) |
| `CRON_SECRET` | no | Protegge `/api/cron`, routine giornaliera facoltativa per gli avvisi di scadenze e follow-up |

## Ruoli

| Ruolo | Permessi |
|---|---|
| Amministratore | Tutto, incluse impostazioni, utenti e registro attività |
| Commerciale | Anagrafiche, opportunità, offerte, agenda, post-vendita, documenti |
| Tecnico | Agenda, sopralluoghi, siti/impianti, post-vendita, scadenze, documenti |
| Sola lettura | Consultazione |

Ogni operazione di scrittura è verificata lato server (`requireWrite`) e registrata nel registro attività.
