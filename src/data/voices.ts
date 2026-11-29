import type { DialogueSpeaker, DialogueTurn, StylePreset, VoiceOption } from '../types/tts';

export const VOICES: VoiceOption[] = [
  {
    name: 'Kore',
    gender: 'Féminine',
    register: 'Narration',
    tone: 'Posée et équilibrée',
    description: 'Une articulation limpide et naturelle, idéale pour la lecture d’articles, d’essais ou de notes vocales.',
    sampleLine: 'Bonjour, je suis Kore. Ma voix posée accompagne volontiers vos articles et récits du quotidien.',
  },
  {
    name: 'Puck',
    gender: 'Masculine',
    register: 'Conversation',
    tone: 'Vive et chaleureuse',
    description: 'Un timbre spontané et énergique qui fonctionne particulièrement bien en podcast et en dialogue.',
    sampleLine: 'Salut, c’est Puck ! Je mets du rythme et de la chaleur dans vos podcasts et présentations.',
  },
  {
    name: 'Charon',
    gender: 'Masculine',
    register: 'Narration',
    tone: 'Grave et informative',
    description: 'Une voix profonde et posée, pensée pour les documentaires, les synthèses longues et les récits immersifs.',
    sampleLine: 'Bonjour, ici Charon. Une diction grave et posée, idéale pour vos documentaires et analyses.',
  },
  {
    name: 'Zephyr',
    gender: 'Féminine',
    register: 'Conversation',
    tone: 'Lumineuse et fluide',
    description: 'Une élocution moderne et aérienne, agréable sur la durée pour les newsletters audio et guides pratiques.',
    sampleLine: 'Bonjour, je m’appelle Zephyr. Un timbre lumineux et fluide pour une lecture agréable à tout moment.',
  },
  {
    name: 'Orus',
    gender: 'Masculine',
    register: 'Journalisme',
    tone: 'Structurée et nette',
    description: 'Un phrasé rigoureux et direct, adapté aux bulletins d’information, revues de presse et synthèses métier.',
    sampleLine: 'Bonjour, je suis Orus. Une voix structurée et précise, adaptée aux chroniques et synthèses.',
  },
  {
    name: 'Aoede',
    gender: 'Féminine',
    register: 'Narration',
    tone: 'Douce et littéraire',
    description: 'Une cadence délicate et expressive pour la fiction, les portraits éditoriaux et les livres audio.',
    sampleLine: 'Bonjour, je suis Aoede. Laissez-moi donner vie à vos histoires avec douceur et naturel.',
  },
  {
    name: 'Fenrir',
    gender: 'Masculine',
    register: 'Journalisme',
    tone: 'Assurée et dynamique',
    description: 'Une présence vocale franche et rythmée pour les annonces, introductions vidéo et présentations.',
    sampleLine: 'Bonjour, je suis Fenrir. J’apporte une énergie claire et assurée à vos messages importants.',
  },
  {
    name: 'Leda',
    gender: 'Féminine',
    register: 'Pédagogie',
    tone: 'Claire et accessible',
    description: 'Un ton ouvert et précis qui facilite la compréhension lors d’explications, cours ou tutoriels.',
    sampleLine: 'Bonjour, ici Leda. Une voix claire et spontanée, pensée pour vos guides et conversations.',
  },
  {
    name: 'Iapetus',
    gender: 'Masculine',
    register: 'Pédagogie',
    tone: 'Articulée et méthodique',
    description: 'Une diction mesurée et rassurante, conçue pour les formations, révisions et résumés structurés.',
    sampleLine: 'Bonjour, je suis Iapetus. Une articulation nette et pédagogique pour vos cours et tutoriels.',
  },
  {
    name: 'Callirrhoe',
    gender: 'Féminine',
    register: 'Conversation',
    tone: 'Sereine et bienveillante',
    description: 'Une intonation apaisante, idéale pour les méditations guidées, messages d’accueil et récits calmes.',
    sampleLine: 'Bonjour, c’est Callirrhoe. Prenez un instant pour écouter vos textes dans le calme.',
  },
  {
    name: 'Autonoe',
    gender: 'Féminine',
    register: 'Journalisme',
    tone: 'Spontanée et vive',
    description: 'Un débit précis et enjoué pour les chroniques culturelles, interviews et formats courts.',
    sampleLine: 'Bonjour, je suis Autonoe. Une voix vive et limpide pour rendre chaque idée accessible.',
  },
  {
    name: 'Enceladus',
    gender: 'Masculine',
    register: 'Narration',
    tone: 'Feutrée et intime',
    description: 'Une voix calme et proche du micro, adaptée aux essais personnels et lectures du soir.',
    sampleLine: 'Bonjour, ici Enceladus. Une présence calme et feutrée pour vos lectures du soir.',
  },
  {
    name: 'Achird',
    gender: 'Masculine',
    register: 'Conversation',
    tone: 'Amicale et chaleureuse',
    description: 'Un timbre masculin positif, souriant et fluide — l’alternative Google la plus proche du style Rémy.',
    sampleLine: 'Bonjour, c’est Achird ! Une voix amicale, positive et chaleureuse pour accompagner tous vos textes en français.',
  },
  {
    name: 'Sadachbia',
    gender: 'Masculine',
    register: 'Conversation',
    tone: 'Vive et animée',
    description: 'Une élocution entraînante et naturelle, excellente pour les vidéos explicatives et podcasts.',
    sampleLine: 'Salut, ici Sadachbia ! Une voix vivante et dynamique, idéale pour captiver votre auditoire.',
  },
  {
    name: 'Umbriel',
    gender: 'Masculine',
    register: 'Conversation',
    tone: 'Détendue et naturelle',
    description: 'Un phrasé souple et sans artifice pour les notes vocales, articles longs et dialogues spontanés.',
    sampleLine: 'Bonjour, je suis Umbriel. Une intonation détendue et naturelle pour des lectures sans effort.',
  },
  {
    name: 'Algieba',
    gender: 'Masculine',
    register: 'Narration',
    tone: 'Douce et fluide',
    description: 'Une voix veloutée et régulière, agréable sur la durée pour les récits et livres audio.',
    sampleLine: 'Bonjour, c’est Algieba. Un timbre doux et fluide, pensé pour les récits longs et posés.',
  },
  {
    name: 'Despina',
    gender: 'Féminine',
    register: 'Narration',
    tone: 'Douce et harmonieuse',
    description: 'Un rythme fluide et délicat qui met en valeur les textes littéraires et chroniques culturelles.',
    sampleLine: 'Bonjour, je suis Despina. Une voix harmonieuse et douce qui met en valeur chaque phrase.',
  },
  {
    name: 'Erinome',
    gender: 'Féminine',
    register: 'Pédagogie',
    tone: 'Nette et articulée',
    description: 'Une diction irréprochable pour les formations, présentations produit et synthèses.',
    sampleLine: 'Bonjour, ici Erinome. Une élocution claire et nette pour vos présentations et tutoriels.',
  },
  {
    name: 'Algenib',
    gender: 'Masculine',
    register: 'Narration',
    tone: 'Râpeuse et expressive',
    description: 'Un grain vocal texturé et singulier qui donne du relief aux récits immersifs et fictions.',
    sampleLine: 'Bonjour, je suis Algenib. Une voix au grain singulier et expressif pour les récits de caractère.',
  },
  {
    name: 'Rasalgethi',
    gender: 'Masculine',
    register: 'Journalisme',
    tone: 'Informative et analytique',
    description: 'Un ton posé et rigoureux adapté aux dossiers de fond, analyses économiques et briefings.',
    sampleLine: 'Bonjour, ici Rasalgethi. Une voix informative et structurée, conçue pour les synthèses détaillées.',
  },
  {
    name: 'Laomedeia',
    gender: 'Féminine',
    register: 'Conversation',
    tone: 'Enjouée et enthousiaste',
    description: 'Une voix lumineuse et souriante pour les annonces, vidéos sociales et accueils chaleureux.',
    sampleLine: 'Bonjour, c’est Laomedeia ! Une énergie lumineuse et enjouée pour vos contenus dynamiques.',
  },
  {
    name: 'Achernar',
    gender: 'Féminine',
    register: 'Narration',
    tone: 'Douce et apaisante',
    description: 'Une présence vocale légère et reposante pour les lectures lentes et contenus bien-être.',
    sampleLine: 'Bonjour, je suis Achernar. Une présence douce et apaisante pour une écoute tout en sérénité.',
  },
  {
    name: 'Alnilam',
    gender: 'Masculine',
    register: 'Journalisme',
    tone: 'Ferme et confiante',
    description: 'Une voix stable et convaincante pour les discours, voix off institutionnelles et actualités.',
    sampleLine: 'Bonjour, ici Alnilam. Une voix ferme et confiante pour porter vos annonces avec clarté.',
  },
  {
    name: 'Schedar',
    gender: 'Masculine',
    register: 'Pédagogie',
    tone: 'Équilibrée et régulière',
    description: 'Une cadence constante et limpide, très confortable pour écouter de longs documents.',
    sampleLine: 'Bonjour, je suis Schedar. Un débit régulier et équilibré, idéal pour lire longtemps confortablement.',
  },
  {
    name: 'Gacrux',
    gender: 'Féminine',
    register: 'Journalisme',
    tone: 'Mûre et assurée',
    description: 'Une voix posée et crédible, taillée pour les documentaires, essais et éditoriaux.',
    sampleLine: 'Bonjour, c’est Gacrux. Une voix mûre et assurée pour les essais, tribunes et documentaires.',
  },
  {
    name: 'Pulcherrima',
    gender: 'Féminine',
    register: 'Journalisme',
    tone: 'Directe et franche',
    description: 'Une diction énergique et précise qui va droit au but dans les formats courts.',
    sampleLine: 'Bonjour, je suis Pulcherrima. Un ton franc et direct qui va droit à l’essentiel.',
  },
  {
    name: 'Zubenelgenubi',
    gender: 'Masculine',
    register: 'Conversation',
    tone: 'Décontractée et accessible',
    description: 'Un ton familier et naturel, idéal pour les discussions informelles et podcasts entre amis.',
    sampleLine: 'Salut, moi c’est Zubenelgenubi. Une voix décontractée et accessible pour vos échanges du quotidien.',
  },
  {
    name: 'Vindemiatrix',
    gender: 'Féminine',
    register: 'Narration',
    tone: 'Tendre et calme',
    description: 'Une intonation douce et expressive qui accompagne les récits intimes et histoires.',
    sampleLine: 'Bonjour, je suis Vindemiatrix. Une diction tendre et calme pour les histoires et lectures posées.',
  },
  {
    name: 'Sadaltager',
    gender: 'Masculine',
    register: 'Pédagogie',
    tone: 'Experte et réfléchie',
    description: 'Une voix cultivée et claire, idéale pour les conférences, cours universitaires et résumés.',
    sampleLine: 'Bonjour, ici Sadaltager. Une voix experte et réfléchie pour vos exposés et analyses.',
  },
  {
    name: 'Sulafat',
    gender: 'Féminine',
    register: 'Conversation',
    tone: 'Chaleureuse et accueillante',
    description: 'Un timbre solaire et empathique, parfait pour les guides audio et introductions.',
    sampleLine: 'Bonjour, c’est Sulafat. Un timbre chaleureux et accueillant qui invite immédiatement à l’écoute.',
  },
];

export const STYLE_PRESETS: StylePreset[] = [
  {
    id: 'natural',
    label: 'Naturel',
    prompt: 'Ton naturel, fluide et posé en français, rythme équilibré',
  },
  {
    id: 'remy',
    label: 'Chaleureux',
    prompt: 'Voix française chaleureuse, souriante, positive, fluide et naturelle',
  },
  {
    id: 'editorial',
    label: 'Éditorial',
    prompt: 'Voix de narrateur éditorial calme, articulée et chaleureuse',
  },
  {
    id: 'radio',
    label: 'Radio',
    prompt: 'Ton clair de journaliste radio, diction précise et rythme vivant',
  },
  {
    id: 'pedagogic',
    label: 'Pédagogue',
    prompt: 'Ton bienveillant et pédagogique, pauses nettes entre les idées',
  },
  {
    id: 'audiobook',
    label: 'Livre audio',
    prompt: 'Narration expressive de livre audio, rythme mesuré et intonations subtiles',
  },
  {
    id: 'intimate',
    label: 'Calme',
    prompt: 'Voix douce, posée et apaisante avec un rythme légèrement ralenti',
  },
];

export const VOCAL_CUES = [
  { token: '<breath>', label: 'Souffle' },
  { token: '<laugh>', label: 'Rire' },
  { token: '|mhm|', label: 'Mhm' },
  { token: '|yeah|', label: 'Ouais' },
] as const;

export interface SoloTemplate {
  id: string;
  label: string;
  title: string;
  voiceName: string;
  style: string;
  text: string;
}

export const SOLO_TEMPLATES: SoloTemplate[] = [
  {
    id: 'chronique',
    label: 'Chronique matinale',
    title: 'Carnet d’écoute matinal',
    voiceName: 'Kore',
    style: 'Voix de narrateur éditorial calme, articulée et chaleureuse',
    text: "Prendre dix minutes le matin pour écouter un texte plutôt que de fixer un écran change la qualité de notre attention. Lorsque les mots passent par la voix, les idées respirent autrement et la mémoire retient l'essentiel sans fatigue visuelle.",
  },
  {
    id: 'cours',
    label: 'Fiche de révision',
    title: 'Synthèse — Cycle de l’eau',
    voiceName: 'Iapetus',
    style: 'Ton bienveillant et pédagogique, pauses nettes entre les idées',
    text: "Le cycle de l'eau repose sur quatre grandes étapes continues : l'évaporation sous l'effet du soleil, la condensation en nuages dans l'atmosphère, les précipitations sous forme de pluie ou de neige, puis le ruissellement vers les rivières et les nappes phréatiques.",
  },
  {
    id: 'annonce',
    label: 'Introduction vidéo',
    title: 'Ouverture d’épisode',
    voiceName: 'Fenrir',
    style: 'Ton clair de journaliste radio, diction précise et rythme vivant',
    text: "Bienvenue dans ce nouvel épisode consacré aux outils numériques sobres. Aujourd'hui, nous voyons comment travailler plus sereinement, organiser ses archives audio hors ligne et garder la maîtrise complète de ses créations.",
  },
];

export interface DialogueTemplate {
  id: string;
  label: string;
  title: string;
  speakers: [DialogueSpeaker, DialogueSpeaker];
  turns: DialogueTurn[];
}

export const DIALOGUE_TEMPLATES: DialogueTemplate[] = [
  {
    id: 'podcast-culture',
    label: 'Entretien podcast',
    title: 'Entretien — Lire avec les oreilles',
    speakers: [
      { name: 'Camille', voiceName: 'Kore', style: 'Animatrice de podcast chaleureuse et curieuse' },
      { name: 'Thomas', voiceName: 'Puck', style: 'Invité enthousiaste, naturel et expressif' },
    ],
    turns: [
      {
        id: 't-1',
        speakerIndex: 0,
        text: "Bonjour Thomas, ravi de vous retrouver aujourd'hui. <breath> Pourquoi l'écoute hors ligne revient-elle autant dans nos habitudes ?",
      },
      {
        id: 't-2',
        speakerIndex: 1,
        text: "Merci Camille ! |mhm| C'est très simple : dans les transports ou en marchant, on veut accéder à ses notes audio sans dépendre du réseau.",
      },
      {
        id: 't-3',
        speakerIndex: 0,
        text: "Et le fait de pouvoir exporter directement un fichier propre change aussi la donne pour archiver ses projets.",
      },
      {
        id: 't-4',
        speakerIndex: 1,
        text: "Exactement, <laugh> on garde tout sous la main, prêt à être réécouté même en mode avion.",
      },
    ],
  },
  {
    id: 'brief-redaction',
    label: 'Dialogue pédagogique',
    title: 'Révision à deux voix',
    speakers: [
      { name: 'Claire', voiceName: 'Leda', style: 'Étudiante curieuse, voix claire et dynamique' },
      { name: 'Marc', voiceName: 'Charon', style: 'Enseignant calme, posé et rassurant' },
    ],
    turns: [
      {
        id: 'd-1',
        speakerIndex: 0,
        text: "Marc, quelle est la différence concrète entre un fichier WAV non compressé et un format compressé ?",
      },
      {
        id: 'd-2',
        speakerIndex: 1,
        text: "Le format WAV conserve l'intégralité du signal audio d'origine sans perte. Il est un peu plus volumineux, mais la restitution des voix reste parfaitement fidèle.",
      },
      {
        id: 'd-3',
        speakerIndex: 0,
        text: "|mhm| Donc pour archiver une narration ou monter une vidéo ensuite, c'est le format idéal.",
      },
    ],
  },
];
