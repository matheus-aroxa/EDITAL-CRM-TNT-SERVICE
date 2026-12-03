// Modelos de e-mail (escopo 6.2): substitui {{variavel}} pelos dados do cliente.
// Não há servidor de e-mail (escopo 6.1): o texto pronto é aberto no programa de e-mail do usuário.
export function fillTemplate(text: string, vars: Record<string, string | null | undefined>) {
  return text.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => vars[k] ?? "");
}

/** Link mailto: com destinatário, assunto e texto (abre Outlook, Gmail etc. configurado no computador) */
export function mailtoUrl(to: string, subject: string, body: string) {
  return `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
