/* CAPTAÇÃO DE CONTATO (Maintor Leads) — um lugar só para a home e para os questionários (22/12/2026).
   O token é público por desenho: a função só cria ou atualiza um lead, com limite por IP e sem duplicar.
   Só é chamada quando a pessoa deixa um WhatsApp; sem telefone, nada sai do navegador. */
export const CRM_URL = 'https://maintor-leads-30a0a804.base44.app/functions/captarLead'
export const CRM_TOKEN = '2l-UaqQnRhF-oi_S6oDqgVSZxFJKyj5kU78QpVGMbuw'
export const registrarLead = (dados) => fetch(CRM_URL, {
  method: 'POST', keepalive: true,
  headers: { 'Content-Type': 'application/json', 'x-site-token': CRM_TOKEN },
  body: JSON.stringify({ frente: 'flow', ...dados }),
})
