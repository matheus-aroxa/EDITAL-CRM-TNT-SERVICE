// Listas fixas usadas em telas e ações (arquivos "use server" só podem exportar funções, por isso ficam aqui)
export const STAGES = ["NEW", "QUALIFIED", "INSPECTION", "DATA_COLLECTION", "PROPOSAL", "NEGOTIATION", "WON", "LOST"] as const;
export const OPEN_STAGES = ["NEW", "QUALIFIED", "INSPECTION", "DATA_COLLECTION", "PROPOSAL", "NEGOTIATION"] as const;
export const PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;
export const ACTIVITY_TYPES = ["INSPECTION", "INTERVENTION", "CHECK", "SUPPORT", "MEETING", "CALL", "FOLLOW_UP", "OTHER"] as const;
export const ACTIVITY_STATUSES = ["PLANNED", "DONE", "CANCELLED"] as const;
export const TICKET_TYPES = ["ASSISTANCE", "MAINTENANCE", "WARRANTY", "DOCUMENT_REQUEST", "OTHER"] as const;
export const TICKET_STATUSES = ["OPEN", "IN_PROGRESS", "WAITING", "RESOLVED", "CLOSED"] as const;
export const DEADLINE_TYPES = ["RENEWAL", "CHECK", "DOCUMENT", "CONTRACT", "RECALL", "OTHER"] as const;
export const QUOTE_STATUSES = ["DRAFT", "SENT", "ACCEPTED", "REJECTED", "SUPERSEDED"] as const;
