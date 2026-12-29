// Projets clients PhantStudio : opérations sur les données du suivi (data.json). Pur, sans écran ni réseau (tests/phant.test.mjs).
export const STATUTS_PH = ['Premier contact', 'Devis envoyé', 'En cours', 'En pause', 'Livré', 'Terminé', 'Sans suite'];
// Mêmes types et étapes que phant-suivi (PROJECT_TYPES dans script.js)
export const TYPES_PH = {
  logo: ['Logo et identité', ['Brief', 'Recherches et croquis', 'Propositions', 'Retours client', 'Finalisation', 'Charte graphique', 'Livraison des fichiers']],
  mariage: ['Mariage et papeterie', ['Brief et questionnaire', 'Moodboard et croquis', 'Proposition V1', 'Retours client', 'Textes validés', 'BAT', 'Impression', 'Livraison']],
  affiche: ['Affiche et événementiel', ['Brief', 'Proposition V1', 'Retours client', 'Déclinaisons', 'BAT', 'Impression ou diffusion']],
  illustration: ['Illustration', ['Brief', 'Croquis', 'Validation du croquis', 'Encrage et couleur', 'Retours client', 'Livraison']],
  autre: ['Autre', ['Brief', 'Proposition V1', 'Retours client', 'Livraison']],
};
const txt = (v, n = 200) => String(v ?? '').trim().slice(0, n);
const rand = pre => pre + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const corpsProjet = type => `## Objectif\n\n\n## Tâches\n${(TYPES_PH[type] || TYPES_PH.autre)[1].map(e => `- [ ] ${e}`).join('\n')}\n\n## Notes\n`;
export const nomClient = c => !c ? 'Client' : [c.firstname, c.lastname].filter(Boolean).join(' ') || societe(c) || 'Sans nom';
export const societe = c => /[\p{L}\d]/u.test(c?.company || '') ? c.company.trim() : '';
export const prix = v => { const n = parseFloat(String(v ?? '').replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null; };
export const euros = n => n.toLocaleString('fr-FR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' €';
export const duree = s => { const m = Math.round((s || 0) / 60), h = Math.floor(m / 60); return !m ? '0 h' : (h ? `${h} h` : '') + (m % 60 ? (h ? ' ' + String(m % 60).padStart(2, '0') : `${m % 60} min`) : ''); };
export const CHAMPS = ['firstname', 'lastname', 'company', 'phone', 'email', 'address', 'deliveryAddress', 'memo'];

// Crée (sans id) ou modifie un client ; seuls les champs fournis changent. Renvoie le client, ou null s'il n'a pas de nom.
export function majClient(d, v, id) {
  const c = id ? d.clients.find(x => x.id === id) : { id: rand('c_'), firstname: '', lastname: '', company: '', email: '', phone: '', address: '', deliveryAddress: '' };
  if (!c) return null;
  const n = { ...c }; for (const k of CHAMPS) if (k in v) n[k] = txt(v[k], k === 'memo' ? 5000 : 300);
  if (!n.firstname && !n.lastname) { if (!n.company) return null; n.lastname = n.company; n.company = ''; } // le suivi affiche prénom + nom
  if (!n.memo) delete n.memo;
  if (id) Object.assign(c, n); else d.clients.push(n);
  if (id && !n.memo) delete c.memo;
  return id ? c : n;
}
// v : { nom, clientId, prix, echeance, demande, type }
export function creerProjet(d, v, now) {
  if (!txt(v.nom) || !d.clients.some(c => c.id === v.clientId)) return null;
  const type = TYPES_PH[v.type] ? v.type : 'autre', p = { id: rand('p_'), createdAt: now, name: txt(v.nom), clientId: v.clientId, type, types: [type], hasBudget: false, hourBudget: null, hourlyRate: 45, price: prix(v.prix),
    status: 'Premier contact', statusChangedAt: now, deadline: v.echeance || '', invoiceUrl: '', description: txt(v.demande, 20000), fictif: false, steps: [], links: [], notes: '', journal: [] };
  d.projects.push(p); return p;
}
export function majProjet(d, id, v, now) {
  const p = d.projects.find(x => x.id === id); if (!p) return null;
  if (STATUTS_PH.includes(v.statut) && v.statut !== p.status) { p.status = v.statut; p.statusChangedAt = now; }
  if ('prix' in v) p.price = prix(v.prix);
  if ('demande' in v) p.description = txt(v.demande, 20000);
  return p;
}
