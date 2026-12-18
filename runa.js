/* ==========================================================
   Runa — la voix et les petits calculs de l'assistante de Cerveau.
   Aucune dépendance, aucun appel réseau : tout ce qui est ici est testable
   et gratuit. L'IA (clé API) n'intervient qu'à la demande, dans app.js.
   ========================================================== */

// Tirage stable : même jour + même graine = même phrase (le briefing ne change pas à chaque ouverture)
export function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export const pick = (arr, seed) => arr[hash(seed) % arr.length];

const L = {
  matin: [
    'Le café est chaud, la to-do aussi. Allez, on y va.',
    'Debout. Le monde ne va pas se terminer tout seul, et ta liste non plus.',
    'Journée neuve, zéro faute pour l’instant. Profites-en.',
    'Tu es plus fort que ta liste. Elle, elle ne le sait pas encore.',
    'Respire, étire-toi, et attaque par le plus petit morceau. Le reste suivra, il est lâche.',
    'Une chose après l’autre : ce n’est pas glamour, mais ça marche.',
  ],
  matinVanne: [
    'Procrastiner demain, c’est possible. Aujourd’hui, c’est déjà pris.',
    'Si ça te rassure, la poussière aussi attend le bon moment.',
    'Ta to-do ne mord pas. Mais elle grossit quand on ne la regarde pas.',
    'Je ne dis pas que tu es lent. Je dis que les tortues t’adorent.',
    'Mourir, c’est la seule deadline qui ne se décale pas. Le reste est négociable.',
  ],
  soir: [
    'Journée bouclée. Pose le sac, pose la tête.',
    'Le feu est allumé, ferme la boutique.',
    'Ce qui n’est pas fait demain aura la même tête. Promis, je ne lui dis rien.',
    'Tu as fait ce que tu pouvais. C’est déjà plus que la moyenne nationale.',
  ],
  soirVanne: [
    'Demain est un autre jour. Souvent le même, en pire, mais bon.',
    'Si tu doutes de toi, regarde les gens qui ne font rien : tu es en avance.',
    'Dors bien. La liste, elle, ne dort jamais, mais elle ne dit rien.',
    'Les petits pas comptent. Ceux sur le canapé aussi, on ne juge pas.',
  ],
  jour: [
    'À mi-parcours : le plus dur, c’est de continuer.',
    'Pause finie ? Alors on repart, doucement mais sûrement.',
    'Une chose après l’autre, et celle-ci est la prochaine.',
  ],
  victoire: [
    'Et d’une. Tu vois que ce n’était pas la mer à boire.',
    'Rayée. Je ne dis pas que je suis fière, mais je souris.',
    'Bam. La liste vient de perdre un point de vie.',
    'Une de moins. Continue, ça devient suspect.',
    'Bien joué. Fais semblant d’être modeste, je ferai semblant d’y croire.',
  ],
  rangee: [
    'Rangé. Ta tête te dit merci.',
    'Dans la boîte. Une idée de moins à porter.',
    'Noté. Tu peux arrêter d’y penser, c’est mon boulot.',
  ],
  rien: [
    'Rien à faire ? Impossible. Capture une idée, ou profite : c’est rare.',
    'Liste vide. Soit tu es un génie, soit tu as oublié de noter. Je parie sur la deuxième.',
  ],
  accueil: {
    retard: n => [`${n > 1 ? n + ' tâches' : 'Une tâche'} en retard. Je ne juge pas, je constate. À voix haute.`, `Du retard : ${n}. Respire, on les range une par une.`],
    boite: n => [`${n} trucs dans la boîte. Deux minutes de tri et la tête est plus légère.`],
    jour: n => [`${n > 1 ? n + ' choses' : 'Une chose'} au programme aujourd’hui. Faisable, je te le dis.`, `${n > 1 ? n + ' tâches' : 'Une tâche'} pour aujourd’hui. On commence par laquelle ?`],
    calme: ['Rien d’urgent. Une idée qui passe ? Capture-la, ta tête n’est pas faite pour stocker.'],
  },
};

// Ce que Runa dit en haut de chaque écran, selon ce qu'il contient
export function parle(ecran, n, seed, n2 = 0) {
  const ln = {
    boite: n === 0 ? ['Boîte vide. Rien ne traîne, ni ici ni dans ta tête. Je suis presque émue.', 'Zéro dans la boîte. Ça mérite un café, et pas un petit.']
      : n <= 3 ? [`${n} ${n > 1 ? 'choses' : 'chose'} dans la boîte. Deux minutes et c’est plié. Chiche ?`, `Seulement ${n} à trier. Même toi, tu peux le faire avant le café.`]
      : [`${n} trucs qui traînent. Ta boîte n’est pas une cave : on trie, un par un.`, `${n} éléments en attente. Je ne juge pas, je compte. Et ça monte.`],
    afaire: n2 > 0 ? [`${n2} en retard. Je ne dis rien, je le note juste.`, `${n2} ${n2 > 1 ? 'tâches' : 'tâche'} en retard. Respire : on commence par la plus vieille.`]
      : n === 0 ? ['Rien à faire. Soit tu as tout fini, soit tu as oublié de noter. Je parie sur la deuxième.']
      : [`${n} à faire, aucun retard. Insolent, ce talent.`, `${n} à faire et personne en retard. Je suis fière. Un peu.`],
    notes: n === 0 ? ['Aucune note gardée pour l’instant. Un cerveau vide, c’est reposant, mais pas très utile.'] : [`${n} notes bien gardées. De quoi briller en société, ou juste t’en souvenir.`, `${n} notes au chaud. Moi, je me souviens de tout. Toi, c’est pour ça que je suis là.`],
    agenda: n === 0 ? ['Rien au programme. Profites-en, ça n’arrive presque jamais.'] : ['Ça se remplit. Je garde un œil dessus, tu gardes l’autre sur l’heure.', 'Voilà la suite. Je te préviens avant, promis. Tu arrives quand même en retard, mais je te préviens.'],
  }[ecran] || [];
  return pick(ln, seed + ecran + n + n2);
}
export const phrase = (cle, seed) => pick(L[cle], seed + cle);
export const accueil = (cle, n, seed) => pick(L.accueil[cle](n), seed + cle);

// « matin » avant midi, « soir » à partir de 17 h, « jour » entre les deux
export const moment = (h) => h >= 5 && h < 12 ? 'matin' : h >= 17 || h < 5 ? 'soir' : 'jour';

/* ---------- « Et maintenant ? » : UNE tâche, formulée en défi ---------- */
// tasks : [{ key, text, due, near }] — near = la tâche termine un projet presque fini
export function prochaine(tasks, today, ignore = []) {
  const days = d => Math.round((Date.parse(d + 'T12:00:00Z') - Date.parse(today + 'T12:00:00Z')) / 864e5);
  const score = t => {
    const n = t.due ? days(t.due) : null;
    let s = n === null ? 5 : n < 0 ? 40 + Math.min(-n, 10) : n === 0 ? 35 : n <= 3 ? 20 : 8;
    if (t.near) s += 15;
    if (t.text.length <= 45) s += 5; // un petit morceau d'abord
    return s;
  };
  return tasks.filter(t => !ignore.includes(t.key)).sort((a, b) => score(b) - score(a) || a.text.length - b.text.length)[0] || null;
}
export const minutes = text => text.length <= 30 ? 10 : text.length <= 70 ? 15 : 25;
export function defi(task, seed) {
  const m = minutes(task.text);
  return pick([
    `${m} minutes, chrono lancé. Tu fais « ${task.text} », rien d’autre. Je surveille.`,
    `Défi : « ${task.text} » en ${m} minutes. Si tu y arrives, je te fais un compliment.`,
    `${m} minutes pour « ${task.text} ». Pas besoin que ce soit parfait, juste que ce soit fait.`,
    `Pari : « ${task.text} » bouclé en ${m} minutes. Tu ne tiens pas, tu me dois un café.`,
  ], seed + task.key);
}

/* ---------- Liste « 90 % » : ce qui est presque fini ---------- */
// items : [{ title, done, total, next }] — seuil 60 %, au moins une tâche ouverte
export function presque(items, seuil = 60) {
  return items.filter(p => p.total >= 2 && p.done < p.total && Math.round(p.done * 100 / p.total) >= seuil)
    .map(p => ({ ...p, pc: Math.round(p.done * 100 / p.total), reste: p.total - p.done }))
    .sort((a, b) => b.pc - a.pc || a.reste - b.reste);
}
export const resteTxt = n => n === 1 ? 'Plus qu’une tâche.' : `Plus que ${n} tâches.`;

/* ---------- Messages délicats : brouillons sans IA ---------- */
export const MESSAGES = [
  ['non', 'Dire non'],
  ['relance', 'Relancer'],
  ['paiement', 'Relancer un paiement'],
  ['retard', 'Annoncer un retard'],
  ['report', 'Reporter un rendez-vous'],
  ['decliner', 'Décliner un projet'],
];
export const TONS = [['doux', 'Doux'], ['net', 'Net et cash']];

export function message(type, { nom = '', sujet = '', ton = 'doux' } = {}) {
  const dest = nom.trim() ? `Bonjour ${nom.trim()},` : 'Bonjour,', s = sujet.trim(), cash = ton === 'net';
  const sj = s ? ` ${s}` : '';
  const T = {
    non: cash
      ? [`Merci d’avoir pensé à moi. Ma réponse est non${s ? ` pour ${s}` : ''}.`, 'Ce n’est pas une question de temps ou d’argent, ça ne correspond pas à ce que je veux faire en ce moment.', 'Je préfère vous le dire clairement plutôt que de vous faire attendre.']
      : [`Merci d’avoir pensé à moi${s ? ` pour ${s}` : ''}, ça me touche.`, 'Après y avoir réfléchi, je préfère décliner : ça ne rentre pas dans ce que je peux assumer correctement en ce moment.', 'Je préfère vous le dire franchement pour que vous puissiez vous organiser autrement.'],
    relance: cash
      ? [`Je reviens vers vous au sujet de${s ? ' ' + s : ' mon dernier message'}, resté sans réponse.`, 'Pouvez-vous me dire où ça en est d’ici la fin de la semaine ? Sans retour de votre part, je considérerai que ce n’est plus d’actualité.']
      : [`Je me permets de revenir vers vous au sujet de${s ? ' ' + s : ' mon dernier message'}.`, 'Avez-vous pu y jeter un œil ? Dites-moi simplement où vous en êtes, même si la réponse est « pas encore ».'],
    paiement: cash
      ? [`Sauf erreur de ma part,${s ? ' la facture ' + s : ' ma facture'} n’est pas encore réglée alors que l’échéance est passée.`, 'Merci de procéder au règlement sous 8 jours. Si le paiement est déjà parti, ignorez ce message et envoyez-moi la preuve.']
      : [`Je me permets de vous écrire au sujet de${s ? ' la facture ' + s : ' ma dernière facture'}, dont l’échéance est dépassée.`, 'Il s’agit peut-être d’un simple oubli : pourriez-vous vérifier de votre côté ? Je reste disponible si quelque chose bloque.'],
    retard: cash
      ? [`Je dois vous prévenir : je ne tiendrai pas le délai prévu${s ? ' pour ' + s : ''}.`, 'Voici la nouvelle date que je peux garantir : [date]. Je ne vous en promets pas une autre que je ne tiendrais pas.']
      : [`Je préfère vous prévenir tout de suite : j’aurai du retard${s ? ' sur ' + s : ''}.`, 'Je vise désormais le [date] et je vous tiens au courant si quoi que ce soit change. Merci de votre patience.'],
    report: cash
      ? [`Je dois reporter notre rendez-vous${sj ? ' (' + s + ')' : ''}.`, 'Je vous propose [date 1] ou [date 2]. Dites-moi ce qui vous arrange.']
      : [`Je suis désolé, je dois déplacer notre rendez-vous${sj ? ' (' + s + ')' : ''}.`, 'Seriez-vous disponible le [date 1] ou le [date 2] ? Je m’adapte, dites-moi ce qui vous convient.'],
    decliner: cash
      ? [`Merci pour votre demande${s ? ' concernant ' + s : ''}.`, 'Je ne prendrai pas ce projet : le cadre ne correspond pas à mon travail. Je vous souhaite de trouver la bonne personne.']
      : [`Merci pour votre confiance${s ? ' concernant ' + s : ''}.`, 'Je ne suis malheureusement pas la bonne personne pour ce projet. Je préfère vous le dire maintenant plutôt que de vous décevoir plus tard. Bonne continuation !'],
  }[type] || [];
  return [dest, ...T, 'Bien cordialement,'].join('\n\n');
}

/* ---------- Voix de Runa pour l'IA ---------- */
export const PERSONA = `Tu es Runa, l’assistante du second cerveau (rún : le secret, le savoir caché). Féminine, claire et pétillante, taquine, cash : l’humour noir et les vannes sont permis, jamais méchants ni humiliants. Un peu têtue et vantarde, avec du cœur. Quand on bosse vite, tu es sérieuse et tu vas droit au but. Tu guides : tu proposes UN prochain pas concret plutôt qu’une liste.`;
