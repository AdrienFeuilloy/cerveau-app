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
    status: 'Premier contact', statusChangedAt: now, deadline: v.echeance || '', invoiceUrl: '', description: txt(v.demande, 20000), fictif: false, steps: [], links: [], notes: '', journal: [], ...(v.cerveau ? { cerveau: v.cerveau } : {}) }; // `cerveau` : la note existe déjà, l'automate n'en crée pas
  d.projects.push(p); return p;
}
export function majProjet(d, id, v, now) {
  const p = d.projects.find(x => x.id === id); if (!p) return null;
  if (STATUTS_PH.includes(v.statut) && v.statut !== p.status) { p.status = v.statut; p.statusChangedAt = now; }
  if ('prix' in v) p.price = prix(v.prix);
  if ('demande' in v) p.description = txt(v.demande, 20000);
  if ('facture' in v) p.invoiceUrl = /^https?:\/\//i.test(txt(v.facture, 500)) ? txt(v.facture, 500) : '';
  if ('acompte' in v) p.depositPaidAt = v.acompte ? jourDe(now) : '';
  if ('solde' in v) { p.balancePaidAt = v.solde ? jourDe(now) : ''; if (v.solde && p.status === 'Livré') { p.status = 'Terminé'; p.statusChangedAt = now; } }
  return p;
}

const jourDe = iso => new Date(iso).toLocaleDateString('sv-SE'); // jour local, pas UTC
export const ACOMPTE = 40; // % du forfait
export const parts = prix => { const a = Math.round((prix || 0) * ACOMPTE) / 100; return { acompte: a, solde: Math.round(((prix || 0) - a) * 100) / 100 }; };
// Chrono : c = { id, nom, t0 (ms, ou null en pause), acc (secondes), jour }
export const ecoule = (c, ms) => !c ? 0 : c.acc + (c.t0 ? Math.max(0, Math.floor((ms - c.t0) / 1000)) : 0);
export const pause = (c, ms) => ({ ...c, acc: ecoule(c, ms), t0: null });
// Heures : même id = même session, donc renvoyer deux fois un envoi en attente ne compte pas double
export function noterTemps(d, v) {
  if (!d.projects.some(p => p.id === v.projectId) || !(v.durationSeconds > 0)) return null;
  const s = (d.sessions = d.sessions || []).find(s => s.id === v.id); if (s) return Object.assign(s, v);
  const n = { id: rand('s_'), stepId: '', category: 'Production', notes: '', ...v }; d.sessions.unshift(n); return n;
}
// Journal : sans jid = nouvelle note ; texte vide = note retirée
export function noterJournal(d, pid, jid, texte, now) {
  const p = d.projects.find(p => p.id === pid); if (!p) return null;
  const t = txt(texte, 20000), J = p.journal = p.journal || [], i = J.findIndex(j => j.id === jid);
  if (jid && i < 0) return null; if (!t) { if (i >= 0) J.splice(i, 1); } else if (i >= 0) J[i].text = t; else J.unshift({ id: rand('j_'), at: now, text: t });
  return p;
}
// Relances, avec les mêmes délais que le suivi. P : projets allégés { id, name, status, depuis, paye }
export const relances = (P, jour) => P.flatMap(p => {
  const n = p.depuis ? Math.round((Date.parse(jour) - Date.parse(p.depuis)) / 864e5) : 0;
  return p.status === 'Devis envoyé' && n >= 10 ? [{ id: p.id, t: `Relancer le devis : ${p.name}`, s: `envoyé il y a ${n} jours` }] : p.status === 'Livré' && !p.paye && n >= 15 ? [{ id: p.id, t: `Solde à vérifier : ${p.name}`, s: `livré il y a ${n} jours` }] : [];
});
// Encaissé dans l'année et reste à encaisser (projets avec forfait, hors entraînement et sans suite)
export function caisse(d, an) {
  let recu = 0, reste = 0;
  for (const p of d.projects) { if (p.fictif || !p.price) continue; const x = parts(p.price);
    for (const [m, at] of [[x.acompte, p.depositPaidAt || p.balancePaidAt], [x.solde, p.balancePaidAt]]) if (at) { if (at.startsWith(an)) recu += m; } else if (!['Premier contact', 'Devis envoyé', 'Sans suite'].includes(p.status)) reste += m; }
  const c = n => Math.round(n * 100) / 100; return { recu: c(recu), reste: c(reste) };
}
