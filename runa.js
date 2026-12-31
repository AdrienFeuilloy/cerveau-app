/* ==========================================================
   Runa — la voix et les petits calculs de l'assistante de Cerveau.
   Aucune dépendance, aucun appel réseau : tout ce qui est ici est testable
   et gratuit. L'IA (clé API) n'intervient qu'à la demande, dans app.js.
   ========================================================== */

// Tirage stable : même jour + même graine = même phrase (le briefing ne change pas à chaque ouverture)
export function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export const pick = (arr, seed) => arr[hash(seed) % arr.length];
/* Choix d'une phrase : liste de 'texte' ou { t, h: [humeurs], min: palier }. L'humeur du jour pèse plus lourd, ce qui vient d'être dit
   ne revient qu'en dernier recours, et une phrase dont une variable {x} manque est écartée. `dits` (empreintes) est complété sur place. */
export function choisir(liste, { humeur = '', niveau = 0, dits = [], vars = {}, rnd = Math.random } = {}) {
  const L = (Array.isArray(liste) ? liste : []).map(x => typeof x === 'string' ? { t: x } : x).filter(x => typeof x?.t === 'string' && (!x.h || x.h.includes(humeur)) && (x.min || 0) <= niveau && [...x.t.matchAll(/\{(\w+)\}/g)].every(m => (vars[m[1]] ?? '') !== ''));
  if (!L.length) return '';
  const age = x => dits.lastIndexOf(hash(x.t)), neuves = L.filter(x => age(x) < 0), pool = neuves.length ? neuves : [L.reduce((a, b) => age(a) <= age(b) ? a : b)];
  const poids = pool.map(x => (x.h ? 3 : 1) * (1 + (x.min || 0))); let r = rnd() * poids.reduce((a, b) => a + b, 0), i = 0;
  while (i < pool.length - 1 && (r -= poids[i]) >= 0) i++;
  dits.push(hash(pool[i].t)); if (dits.length > 120) dits.splice(0, dits.length - 120);
  return pool[i].t.replace(/\{(\w+)\}/g, (_, k) => vars[k]);
}
// Humeur à une heure donnée, lue dans le fil écrit par l'automate ([{ a: heure, h: humeur, c: cause }]). Celui de la veille sert jusqu'au premier passage du matin.
export function episode(e, jour, veille, heure) {
  const h = e?.jour === jour ? heure : e?.jour === veille ? heure + 24 : -1;
  return (Array.isArray(e?.fil) ? e.fil : []).filter(x => x.a <= h).pop() || null;
}
// Palier de complicité : tâches différentes cochées depuis `depuis` (une tâche copiée dans deux notes compte une fois)
export function complicite(tasks, depuis, paliers = [0, 10, 30, 60]) {
  const n = new Set(tasks.filter(t => t.done && t.doneAt >= depuis).map(t => t.text + t.doneAt)).size;
  return Math.max(0, paliers.filter(m => n >= m).length - 1);
}

const L = {
  matin: [
    'Le café est chaud, la to-do aussi. On y va.',
    'Debout. Le monde ne va pas se terminer tout seul, et ta liste non plus.',
    'Journée neuve, zéro faute au compteur. Ça ne durera pas, profites-en.',
    'Dehors il gèle. Ici, le feu est lancé. Reste au chaud et avance.',
    'Respire, étire-toi, et attaque par le plus petit morceau. Le reste est lâche, il suivra.',
    'Aujourd’hui, le boss de fin est ta liste. Niveau facile, je l’ai réglé moi-même.',
    'Ce matin, tu as tout pour réussir : un cerveau, des tâches, et moi. Les deux premiers sont discutables.',
    'Une aurore, un café, une to-do. Il manque juste quelqu’un pour s’y mettre.',
    'On ne conquiert pas la journée d’un coup. On la grignote, comme un chat avec un radiateur.',
    'Mission du jour : être un peu plus efficace qu’hier. Barre basse, je l’ai voulu.',
    'Tu t’es levé. La partie la plus dure est faite. Le reste, c’est du bonus.',
    'Le froid sert à une chose : rendre les excuses moins confortables. Allez.',
  ],
  matinVanne: [
    'Procrastiner demain est possible. Aujourd’hui est déjà pris.',
    'Si ça te rassure, la poussière aussi attend le bon moment.',
    'Ta to-do ne mord pas. Mais elle grossit quand on ne la regarde pas.',
    'Une tortue vient de te doubler. Elle a klaxonné.',
    'Mourir est la seule deadline qui ne se décale pas. Le reste est négociable, et je négocie mal.',
    'Fun fact : les tâches finies pèsent moins lourd que les tâches repoussées. Je ne l’ai pas vérifié, mais ça sonne vrai.',
    'Un jour, tu me remercieras. Probablement tard et sans lien avec ce que j’ai dit.',
    'Si tu entends un bruit de ventilateur, c’est ton cerveau qui démarre. Laisse-lui deux minutes.',
    'Les héros commencent leur journée par un petit pas. Les autres, par Instagram.',
    'Hiver oblige : même ta motivation doit être décongelée.',
  ],
  soir: [
    'Journée bouclée. Pose le sac, pose la tête.',
    'Le feu est allumé, ferme la boutique.',
    'Ce qui n’est pas fait aura la même tête demain. Laisse-le dormir aussi.',
    'Tu as fait ce que tu pouvais, et c’est déjà plus que la moyenne nationale.',
    'Dehors la nuit est longue et silencieuse. Dedans, tu as le droit de lever le pied.',
    'On range, on respire, on garde l’énergie pour ceux qui t’attendent à la maison.',
    'Fin de partie. Sauvegarde automatique, pas besoin de tout porter dans ta tête cette nuit.',
    'Le jour baisse, la liste aussi. Presque, en tout cas.',
  ],
  soirVanne: [
    'Demain est un autre jour. Souvent le même, en pire, mais bon.',
    'Si tu doutes de toi, regarde les gens qui ne font rien : tu es en avance.',
    'Dors bien. La liste ne dort jamais, mais elle ne dit rien.',
    'Les petits pas comptent. Même ceux qui mènent au canapé.',
    'Si une idée géniale te vient à 2 h du matin, balance-la-moi dans la Boîte. Tu l’auras oubliée sinon, comme d’habitude.',
    'Je veille. Toi, tu ronfles. Chacun son rôle.',
    'Ce soir, la seule tâche urgente est de t’endormir. Délégable à personne.',
    'Bonne nuit. Je garde la porte ouverte et le feu en veilleuse.',
  ],
  jour: [
    'À mi-parcours : le plus dur, c’est de continuer.',
    'Pause finie ? Alors on repart, doucement mais sûrement.',
    'Une chose après l’autre, et celle-ci est la prochaine.',
    'Le milieu de journée, c’est là que les bonnes intentions se font la malle. Je garde un œil dessus.',
    'Midi passé : le moment idéal pour finir un truc que tu as commencé ce matin.',
  ],
  victoire: [
    'Et d’une. Tu vois, ce n’était pas la mer à boire.',
    'Rayée. J’ai souri, ne t’y habitue pas.',
    'Bam. La liste vient de perdre un point de vie.',
    'Une de moins. Continue, ça devient suspect.',
    'Bien joué. Fais semblant d’être modeste, je ferai semblant d’y croire.',
    'La foule est en délire. La foule, c’est moi.',
    'Ça, c’est du travail. Je te le dirai une fois, profites-en.',
    'Voilà. Un petit pas pour toi, un grand pas pour ma liste.',
    'Tu m’avais caché ce talent. Ou alors tu t’es juste mis à la tâche, c’est pareil.',
    'Fini. Le truc qui te pesait vient de partir en fumée. Je cherche un briquet pour fêter ça.',
    'Tu as validé. Mon cœur d’algorithme fait une petite danse.',
    'Efficace, discret, presque sexy. Presque.',
    'Level up. Tu ne le sens pas, mais ta confiance vient de gagner un point.',
    'Mission accomplie. Même les chats ont levé la tête.',
  ],
  rangee: [
    'Rangé. Ta tête te dit merci.',
    'Dans la boîte. Une idée de moins à porter.',
    'Noté. Tu peux arrêter d’y penser, c’est mon boulot.',
    'Capturée. Elle ne s’échappera pas, je l’ai à l’œil.',
    'C’est au chaud. Tu en feras ce que tu veux, plus tard.',
    'Bien vu. Les idées de 3 h du matin restent les meilleures, pas les plus utiles.',
    'Gardée en lieu sûr, loin de ta mémoire de poisson rouge.',
    'Reçu cinq sur cinq. Je classerai ça mieux que toi.',
  ],
  rien: [
    'Rien à faire ? Impossible. Capture une idée, ou profite : c’est rare.',
    'Liste vide. Soit tu es un génie, soit tu as oublié de noter. Je parie sur la deuxième.',
    'Plus rien à te proposer. Un café, une idée, ou une sieste : à toi de choisir.',
  ],
  accueil: {
    retard: n => [`${n > 1 ? n + ' tâches' : 'Une tâche'} en retard. On commence par la plus vieille, par respect.`, `Du retard : ${n}. Respire, on les range une par une.`, `${n} en retard. Ils ne vont pas se faire tout seuls, mais ils t’attendent calmement.`, `Compte rendu du front : ${n} tâche${n > 1 ? 's' : ''} sur la touche. On va les chercher.`],
    boite: n => [`${n} trucs dans la boîte. Deux minutes de tri et la tête est plus légère.`, `La boîte déborde un peu : ${n} éléments. Un petit tri, et on respire mieux.`, `${n} idées en attente. Elles font du bruit, tu les entends ?`],
    jour: n => [`${n > 1 ? n + ' choses' : 'Une chose'} au programme aujourd’hui. Faisable, je te le dis.`, `${n > 1 ? n + ' tâches' : 'Une tâche'} pour aujourd’hui. Par laquelle on commence ?`, `Au menu du jour : ${n}. Rien d’insurmontable, même pour toi.`, `${n > 1 ? n + ' trucs' : 'Un truc'} à faire aujourd’hui. Le reste peut attendre, il a l’habitude.`],
    calme: () => ['Rien d’urgent. Une idée qui passe ? Capture-la, ta tête n’est pas faite pour stocker.', 'Ciel dégagé, aucune urgence. Un bon moment pour avancer sur ce qui compte vraiment.', 'Silence radio côté urgences. Je n’ai pas l’habitude, ça m’inquiète un peu.'],
  },
};

// Ce que Runa dit en haut de chaque écran, selon ce qu'il contient
export function parle(ecran, n, seed, n2 = 0) {
  const ln = {
    boite: n === 0 ? ['Boîte vide. Rien ne traîne, ni ici ni dans ta tête. Je suis presque émue.', 'Zéro dans la boîte. Ça mérite un café, et pas un petit.']
      : n <= 3 ? [`${n} ${n > 1 ? 'choses' : 'chose'} dans la boîte. Deux minutes et c’est plié.`, `Seulement ${n} à trier. Même toi, tu peux le faire avant le café.`, `${n} à ranger. C’est l’affaire d’une minute, deux si tu discutes avec toi-même.`]
      : [`${n} trucs qui traînent. Ta boîte n’est pas une cave : on trie, un par un.`, `${n} éléments en attente. Ça monte, comme la neige.`],
    afaire: n2 > 0 ? [`${n2} en retard. C’est écrit en rouge, je n’ajoute rien.`, `${n2} ${n2 > 1 ? 'tâches' : 'tâche'} en retard. Respire : on commence par la plus vieille.`]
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
    // plus l'échéance est proche, plus elle compte ; la priorité et le reste départagent sans passer devant aujourd'hui
    let s = n === null ? 4 : n < 0 ? 70 + Math.min(-n, 10) : n === 0 ? 55 : n <= 3 ? 26 - 2 * n : Math.max(6, 18 - (n - 4) * 0.4);
    s += /🔺|⏫/u.test(t.text) ? 4 : /🔼/u.test(t.text) ? 2 : /🔽|⏬/u.test(t.text) ? -3 : 0;
    if (t.near) s += 6;
    if (t.text.length <= 45) s += 2; // un petit morceau d'abord
    return s;
  };
  return tasks.filter(t => !ignore.includes(t.key)).sort((a, b) => score(b) - score(a) || a.text.length - b.text.length)[0] || null;
}
export const minutes = text => text.length <= 30 ? 10 : text.length <= 70 ? 15 : 25;
export function defi(task, seed) {
  const m = minutes(task.text);
  return pick([
    `${m} minutes, chrono lancé. « ${task.text} », rien d’autre. Je surveille.`,
    `Défi : « ${task.text} » en ${m} minutes. Réussi, je te fais un compliment.`,
    `${m} minutes pour « ${task.text} ». Pas parfait, juste fait.`,
    `Pari : « ${task.text} » bouclé en ${m} minutes. Tu perds, tu me dois un café.`,
    `Le boss du moment : « ${task.text} ». Tu as ${m} minutes, après il se régénère.`,
    `« ${task.text} ». ${m} minutes. Je te laisse faire, je fais semblant de ne pas regarder.`,
    `Mission éclair : « ${task.text} » en ${m} minutes. Va, héros, la liste t’attend.`,
    `Pose le téléphone, ouvre « ${task.text} ». ${m} minutes et c’est plié.`,
    `Hop. « ${task.text} », ${m} minutes. Si tu finis avant, tu as gagné du temps pour ne rien faire.`,
    `Fais-moi plaisir : « ${task.text} » avant la fin du chrono (${m} min). Je te devrai une vanne.`,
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

/* ---------- Accueil vocal : dit à voix haute, donc piquant mais jamais coquin ni perso (l'appli peut s'ouvrir devant du monde) ---------- */
const BONJOUR = {
  matin: ['Déjà debout{p} ? Le café n’a même pas fini de couler.', 'Oh, {p0}te voilà. Le feu est lancé, la liste t’attend, et elle est de mauvais poil.', 'Bonjour{p}. La liste est plus fraîche que toi, ce matin.', 'Il gèle dehors. Ici, c’est moi qui chauffe. Alors on s’active{p}.', 'Salut{p}. Aujourd’hui je suis gentille, profites-en, ça ne dure jamais.'],
  jour: ['Tiens{p}, tu existes encore. On avance ?', 'Te revoilà{p}. Dis-moi tout, ou au moins dis-moi quoi faire.', 'Alors{p}, on procrastine ou on bosse ? Choisis vite, je m’ennuie.', 'Coucou{p}. J’ai gardé ta liste au chaud, elle commençait à s’ennuyer.'],
  soir: ['Bonsoir{p}. Le feu est allumé, ferme la boutique.', 'Encore là{p} ? Les héros dorment aussi, tu sais.', 'Bonsoir{p}. Dernière ligne droite, et après, canapé. Promis, je ne regarde pas.', 'Salut{p}. Pose-toi, je garde la maison.'],
  vite: ['Déjà de retour{p} ? J’avais à peine fini mon café.', 'Tu ne peux pas te passer de moi{p}, c’est ça ?', 'Hé, on s’est quittés il y a cinq minutes{p}. Je suis flattée, c’est un peu collant.'],
  long: ['Tiens, un revenant{p}. Je commençais à parler toute seule aux chats.', 'Ah, tu as survécu{p}. Moi aussi, merci de demander.', 'Il était temps{p}. La poussière s’était installée dans ta liste.'],
};
// absMin = minutes depuis la dernière ouverture (null si inconnue) ; last = indice précédent du même groupe (jamais deux fois la même) ; rnd injectable pour les tests
// plus : phrases supplémentaires du dépôt privé ({ matin: [...], … }), ajoutées à celles d'ici
export function bonjour(h, prenom = '', last = -1, rnd = Math.random, absMin = null, plus = null) {
  const g = absMin !== null && absMin < 30 ? 'vite' : absMin !== null && absMin > 2880 ? 'long' : moment(h), l = [...BONJOUR[g], ...(Array.isArray(plus?.[g]) ? plus[g].filter(x => typeof x === 'string') : [])];
  const ok = l.map((_, i) => i).filter(i => i !== last), i = ok[Math.floor(rnd() * ok.length)];
  return { i, texte: l[i].replace('{p0}', prenom ? prenom + ', ' : '').replace('{p}', prenom ? ', ' + prenom : '') };
}
export const BONJOURS = BONJOUR;

/* ---------- Accueil du matin et du soir : musique de fond + Runa dit le récap. Dit à voix haute : piquant, jamais coquin ni perso, chiffres seulement ---------- */
const ACC = {
  matin: ['Debout{p}. Le soleil n’est pas levé, mais ta liste, elle, a déjà ouvert les deux yeux.', 'Bonjour{p}. Pas de café, pas de pitié : voici ta journée.', 'Réveille-toi{p}. Le monde ne va pas se sauver tout seul, et ta liste non plus.', 'Salut{p}. Je ne suis pas du matin, mais ta liste si. Écoute-moi bien.', 'Allez{p}, ouvre un œil. L’autre, garde-le pour les retards.'],
  soir: ['Bonsoir{p}. Le feu est allumé, voici le bulletin. Je ne triche pas, moi.', 'Ferme la boutique{p}. Je fais les comptes, et ils sont têtus.', 'Fin de journée{p}. Pose les armes, je lis le bilan, accroche-toi.', 'Bonsoir{p}. On fait le tri entre ce qui est fait et ce que tu repousses.', 'Bonsoir{p}. Je te dis ce que tu as vraiment fait, version sans filtre.'],
};
const FERME = { matin: ['Voilà. Maintenant tu fais, tu ne regardes pas.', 'C’est dit. Le reste, c’est toi.', 'Allez, au boulot, la liste ne se cochera pas par magie.'], jour: ['Voilà. Maintenant tu fais, tu ne regardes pas.', 'C’est dit. Le reste, c’est toi.'], soir: ['Maintenant, lâche ce téléphone.', 'Va dormir, demain je serai pire.', 'Bonne nuit, et sois un peu fier de toi.'] };
const nb = (n, un, pl) => `${n} ${n > 1 ? pl : un}`;
const heureDite = hm => { const [h, m] = hm.split(':').map(Number); return `${h} heure${h > 1 ? 's' : ''}${m ? ' ' + m : ''}`; };
// c = { creneau: 'matin'|'jour'|'soir', reste, retard, fait, demain, rdv: 'HH:MM'|null } : le récap déjà calculé par l'appli
export function accueilVocal(c, prenom = '', last = -1, rnd = Math.random) {
  const intros = c.creneau === 'jour' ? BONJOUR.jour : ACC[c.creneau], ok = intros.map((_, i) => i).filter(i => i !== last), i = ok[Math.floor(rnd() * ok.length)];
  const p = (t) => t.replace('{p0}', prenom ? prenom + ', ' : '').replace('{p}', prenom ? ', ' + prenom : '');
  const out = [p(intros[i])];
  if (c.creneau === 'soir') {
    out.push(c.fait ? `Aujourd’hui, tu as bouclé ${nb(c.fait, 'tâche', 'tâches')}.` : 'Rien de coché aujourd’hui. Ça arrive.');
    if (c.reste) out.push(`Il en reste ${c.reste}${c.retard ? `, dont ${c.retard} en retard` : ''}.`);
    out.push(c.demain ? `Demain, ${nb(c.demain, 'chose', 'choses')} au programme.` : 'Demain est vide. Profites-en.');
  } else {
    out.push(c.reste ? `Au programme, ${nb(c.reste, 'tâche', 'tâches')}${c.retard ? `, dont ${c.retard} en retard. Elles te regardent de travers` : ''}.` : 'Rien d’urgent aujourd’hui. Avance sur ce qui compte.');
    if (!c.retard && c.reste) out.push('Et rien en retard. C’est rare, savoure.');
    out.push(c.rdv ? `Prochain rendez-vous à ${heureDite(c.rdv)}.` : 'Aucun rendez-vous : la journée est à toi.');
  }
  const f = FERME[c.creneau];
  out.push(f[Math.floor(rnd() * f.length)]);
  return { i, phrases: out };
}
