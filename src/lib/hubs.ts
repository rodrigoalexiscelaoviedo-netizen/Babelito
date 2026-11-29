/**
 * Las 5 puertas de la app. Cada puerta agrupa herramientas por lo que la persona
 * quiere HACER (hablar, escuchar y leer, recordar, ver su avance), no por cómo
 * están construidas. Las rutas existentes no cambian.
 */

export type HubId = "speak" | "learn" | "remember" | "me";

export interface HubText {
  title: string;
  desc: string;
}

export interface HubItem {
  to: string;
  icon: string;
  en: HubText;
  /** Sin versión catalana todavía: la herramienta se oculta en catalán. */
  ca?: HubText;
  /** Marca el ítem principal ("empezá por acá") de la puerta. */
  featured?: boolean;
  /** Muestra la cantidad de repasos pendientes. */
  dueBadge?: boolean;
  /** Solo aparece si la llamada en vivo está disponible (servidor y navegador). */
  requiresLive?: boolean;
  /** Etiqueta corta sobre la tarjeta (por ejemplo "beta"). */
  badge?: string;
}

export interface HubDef {
  id: HubId;
  path: string;
  icon: string;
  en: { nav: string; title: string; subtitle: string };
  ca: { nav: string; title: string; subtitle: string };
  items: HubItem[];
}

export const HUBS: HubDef[] = [
  {
    id: "speak",
    path: "/speak",
    icon: "MessageCircle",
    en: { nav: "Speak", title: "Speak", subtitle: "Practise talking: the fastest way to get fluent." },
    ca: { nav: "Parlar", title: "Parlar", subtitle: "Practica parlant: la manera més ràpida d'aprendre." },
    items: [
      {
        // Protagonista: hablar en voz alta. Si el navegador no puede, el chat ocupa su lugar.
        to: "/live",
        icon: "Phone",
        requiresLive: true,
        featured: true,
        en: { title: "Call your AI coach", desc: "Talk out loud, face to face: free chat, real-life situations or a surprise call." },
        ca: { title: "Truca al teu coach", desc: "Parla en veu alta, cara a cara: xat lliure, situacions reals o una trucada sorpresa." },
      },
      {
        to: "/conversation",
        icon: "MessageCircle",
        en: { title: "Chat", desc: "Write with your coach and get corrections as you go." },
        ca: { title: "Xat", desc: "Escriu amb el coach i rep correccions." },
      },
      {
        to: "/situations",
        icon: "Target",
        en: { title: "Situations", desc: "Airport, restaurant, interview… train one real-life situation from every angle." },
        ca: { title: "Situacions", desc: "Aeroport, restaurant, entrevista… entrena una situació real des de tots els angles." },
      },
      {
        to: "/sounds",
        icon: "Mic",
        en: { title: "Pronunciation", desc: "Train the sounds that are hard for Spanish speakers." },
        ca: { title: "Pronunciació", desc: "Entrena els sons difícils." },
      },
      {
        to: "/correct",
        icon: "PencilLine",
        en: { title: "Fix my writing", desc: "Paste an email or message and get it corrected." },
        ca: { title: "Corregeix la meva escriptura", desc: "Enganxa un correu o missatge." },
      },
    ],
  },
  {
    id: "learn",
    path: "/learn",
    icon: "Headphones",
    en: { nav: "Learn", title: "Listen & read", subtitle: "Absorb English with content you actually enjoy." },
    ca: { nav: "Aprendre", title: "Escoltar i llegir", subtitle: "Aprèn amb contingut que t'agrada." },
    items: [
      {
        to: "/stories",
        icon: "BookText",
        featured: true,
        en: { title: "Stories", desc: "Short stories at your level. Tap words to understand them, then check what you got." },
        ca: { title: "Històries", desc: "Històries curtes al teu nivell." },
      },
      {
        to: "/reading",
        icon: "BookOpen",
        en: { title: "Reading", desc: "Everyday texts: read, tap words, answer a quick check." },
        ca: { title: "Lectura", desc: "Textos per a la vida quotidiana." },
      },
      {
        to: "/listening",
        icon: "Headphones",
        en: { title: "Listening", desc: "Hear how natives really sound, and train your ear in 2 minutes." },
        ca: { title: "Escolta", desc: "Entén la parla ràpida i natural." },
      },
      {
        to: "/news",
        icon: "Newspaper",
        en: { title: "AI news", desc: "Recent AI release notes, summarised, with a link to each full note." },
      },
      {
        to: "/dictation",
        icon: "Keyboard",
        en: { title: "Dictation", desc: "Listen and type what you hear. The sentences you miss go to Review." },
        ca: { title: "Dictat", desc: "Escolta i escriu el que sents. Les frases que falles van al repàs." },
      },
      {
        to: "/lens",
        icon: "Camera",
        en: { title: "Photo helper", desc: "Take a photo of a menu or sign and understand it." },
      },
    ],
  },
  {
    id: "remember",
    path: "/remember",
    icon: "Layers",
    en: { nav: "Remember", title: "Remember", subtitle: "Make what you learn stay in your head." },
    ca: { nav: "Recordar", title: "Recordar", subtitle: "Fes que el que aprens es quedi." },
    items: [
      {
        to: "/review",
        icon: "Layers",
        featured: true,
        dueBadge: true,
        en: { title: "Daily review", desc: "Your saved words and phrases come back right before you'd forget them. About 5 minutes." },
        ca: { title: "Repàs diari", desc: "Uns minuts al dia." },
      },
      {
        to: "/words",
        icon: "BookMarked",
        en: { title: "My words", desc: "The words you saved while reading. Hear them, practise them or mark them as known." },
        ca: { title: "Les meves paraules", desc: "Tot el que has desat." },
      },
      {
        to: "/chunks",
        icon: "Library",
        en: { title: "Phrase library", desc: "Ready-made expressions for work and daily life. Add the ones you want to use." },
        ca: { title: "Biblioteca d'expressions", desc: "Expressions ja fetes." },
      },
      {
        to: "/grammar",
        icon: "GraduationCap",
        en: { title: "Grammar", desc: "Short lessons on the mistakes you actually make." },
        ca: { title: "Gramàtica", desc: "Lliçons curtes sobre els errors que fas de veritat." },
      },
      {
        to: "/mistakes",
        icon: "TrendingDown",
        en: { title: "My mistakes", desc: "The errors your coach spotted when you speak and write, turned into exercises." },
        ca: { title: "Els meus errors", desc: "Els errors que el coach ha vist quan parles i escrius, convertits en exercicis." },
      },
    ],
  },
  {
    id: "me",
    path: "/me",
    icon: "User",
    en: { nav: "Me", title: "My progress", subtitle: "See how far you've come and what's next." },
    ca: { nav: "Jo", title: "El meu progrés", subtitle: "Mira fins on has arribat." },
    items: [
      {
        to: "/progress",
        icon: "BarChart3",
        featured: true,
        en: { title: "Progress & level", desc: "Your level ladder, streak, stats and reports." },
        ca: { title: "Progrés", desc: "El teu nivell, ratxa i estadístiques." },
      },
      {
        to: "/profile",
        icon: "User",
        en: { title: "Profile & settings", desc: "Level, voice, reminders and goals." },
        ca: { title: "Perfil i ajustos", desc: "Nivell, veu i recordatoris." },
      },
    ],
  },
];

export const hubById = (id: HubId): HubDef => HUBS.find((h) => h.id === id) as HubDef;

/** Herramientas visibles según el idioma que se aprende (el catalán aún no tiene todo). */
export function visibleItems(hub: HubDef, language: string | null | undefined): Array<HubItem & { text: HubText }> {
  const ca = language === "ca";
  return hub.items.filter((i) => !ca || i.ca).map((i) => ({ ...i, text: ca ? (i.ca as HubText) : i.en }));
}

/** ¿Qué puerta contiene esta ruta? (para marcarla activa en el menú). */
export function hubForPath(pathname: string): HubDef | null {
  return (
    HUBS.find((h) => pathname === h.path || h.items.some((i) => pathname === i.to || pathname.startsWith(`${i.to}/`))) ?? null
  );
}
