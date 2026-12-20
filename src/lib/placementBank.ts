/**
 * Banco del test de nivel: 10 ítems por escalón (A1–C1), con 5 formatos:
 * choice (elegir), fix (cuál frase es correcta), listen (escuchar y elegir), visual (emoji), read (lectura breve + pregunta).
 * Ver docs/DISENO-test-nivel.md. Los textos del banco están en código porque el test
 * es estable; si crece, se pasan a la base de datos.
 */
import type { PlacementItem } from "./placement";
import type { Level } from "./types";

type Row = [Level, PlacementItem["format"], PlacementItem["skill"], string, string[], number, string?];

function build(prefix: string, rows: Row[]): PlacementItem[] {
  return rows.map(([level, format, skill, a, opts, answer, extra], i) => {
    const item: PlacementItem = {
      id: `${prefix}-${String(i + 1).padStart(2, "0")}`,
      level,
      skill,
      format,
      prompt: a,
      options: opts,
      answer,
    };
    if (format === "listen") item.audio = extra ?? a;
    if (format === "visual") item.visual = extra ?? a;
    if (format === "read") item.passage = extra;
    return item;
  });
}

// ── Inglés ─────────────────────────────────────────────────────────────────────

export const PLACEMENT_EN: PlacementItem[] = build("en", [
  // A1
  ["A1", "choice", "grammar", "I ___ a teacher.", ["am", "is", "are", "be"], 0],
  ["A1", "choice", "vocab", "The opposite of 'hot' is ___.", ["cold", "tall", "new", "fast"], 0],
  ["A1", "choice", "grammar", "We ___ to school every day.", ["go", "goes", "going", "gone"], 0],
  ["A1", "fix", "grammar", "Which sentence is correct?", ["She like pizza.", "She likes pizza.", "She liking pizza.", "She is like pizza."], 1],
  ["A1", "listen", "listening", "Listen and choose the sentence you hear.", ["I have a red bag.", "I have a red cat.", "I hate a red bag.", "I have a bed bag."], 0, "I have a red bag."],
  ["A1", "listen", "listening", "Listen and choose the sentence you hear.", ["The cat is under the table.", "The cat is on the table.", "The hat is under the table.", "The cat is under the chair."], 0, "The cat is under the table."],
  ["A1", "visual", "visual", "What is this?", ["apple", "banana", "orange", "bread"], 0, "🍎"],
  ["A1", "fix", "grammar", "Which sentence is correct?", ["I am a student.", "I is a student.", "I are a student.", "I be a student."], 0],
  // A2
  ["A2", "choice", "grammar", "I ___ to learn English.", ["need", "need to", "needs", "needing"], 1],
  ["A2", "choice", "grammar", "She is taller ___ her sister.", ["that", "than", "then", "as"], 1],
  ["A2", "choice", "vocab", "We usually ___ breakfast at eight.", ["do", "make", "have", "take"], 2],
  ["A2", "choice", "grammar", "How ___ water do you drink every day?", ["many", "much", "few", "lot"], 1],
  ["A2", "fix", "grammar", "Which sentence is correct?", ["I went to the cinema yesterday.", "I go to the cinema yesterday.", "I going to the cinema yesterday.", "I have went to the cinema yesterday."], 0],
  ["A2", "fix", "grammar", "Which sentence is correct?", ["There are two books on the table.", "There is two books on the table.", "There be two books on the table.", "There are two book on the table."], 0],
  ["A2", "listen", "listening", "Listen and choose the sentence you hear.", ["Can you open the window, please?", "Can you close the window, please?", "Can you open the door, please?", "Can you open the windows, please?"], 0, "Can you open the window, please?"],
  ["A2", "visual", "visual", "What is the weather like?", ["It's sunny.", "It's raining.", "It's snowing.", "It's windy."], 1, "🌧️"],
  // B1
  ["B1", "choice", "grammar", "If I ___ more time, I would travel.", ["have", "had", "will have", "would have"], 1],
  ["B1", "choice", "grammar", "I've lived here ___ 2019.", ["for", "since", "during", "from"], 1],
  ["B1", "choice", "vocab", "Let me ___ you through the report.", ["walk", "pass", "drive", "go"], 0],
  ["B1", "choice", "grammar", "He suggested ___ to the beach.", ["to go", "going", "go", "went"], 1],
  ["B1", "fix", "grammar", "Which sentence is correct?", ["I haven't finished my homework yet.", "I haven't finish my homework yet.", "I didn't finish my homework yet.", "I not finished my homework yet."], 0],
  ["B1", "fix", "grammar", "Which sentence is correct?", ["I'm used to waking up early.", "I'm used to wake up early.", "I used to waking up early.", "I'm use to waking up early."], 0],
  ["B1", "listen", "listening", "Listen and choose the sentence you hear.", ["I was going to call you last week.", "I was going to call you next week.", "I was going to fall you last week.", "I was going to call you last weekend."], 0, "I was going to call you last week."],
  ["B1", "visual", "visual", "What does this show?", ["a calendar", "a map", "a book", "a clock"], 0, "📅"],
  // B2
  ["B2", "choice", "grammar", "By next year, I ___ here for a decade.", ["will work", "will be working", "will have worked", "work"], 2],
  ["B2", "choice", "grammar", "The report ___ by the manager before the meeting.", ["was written", "wrote", "has wrote", "is writing"], 0],
  ["B2", "choice", "vocab", "To 'chase up' something means to:", ["abandon it", "follow up / remind", "speed up", "cancel"], 1],
  ["B2", "choice", "grammar", "I'd rather you ___ me before you decide.", ["told", "tell", "will tell", "telling"], 0],
  ["B2", "fix", "grammar", "Which sentence is correct?", ["She asked me where I lived.", "She asked me where did I live.", "She asked me where I did live.", "She asked me I lived where."], 0],
  ["B2", "fix", "grammar", "Which sentence is correct?", ["Had I known, I would have come.", "Had I knew, I would have come.", "If I had knew, I would have come.", "Had I known, I would come."], 0],
  ["B2", "listen", "listening", "Listen and choose the sentence you hear.", ["Despite the rain, we went for a long walk.", "Because of the rain, we went for a long walk.", "Despite the rain, we stayed at home.", "Despite the train, we went for a long walk."], 0, "Despite the rain, we went for a long walk."],
  ["B2", "visual", "visual", "What is happening?", ["They are arguing.", "They are shaking hands.", "They are running.", "They are sleeping."], 1, "🤝"],
  // C1
  ["C1", "choice", "grammar", "___ harder, she would have passed.", ["If she studied", "Had she studied", "She had studied", "Did she study"], 1],
  ["C1", "choice", "grammar", "Not only ___ late, but he also forgot the documents.", ["he arrived", "did he arrive", "he did arrive", "arrived he"], 1],
  ["C1", "choice", "vocab", "'Ubiquitous' means:", ["very rare", "found everywhere", "dangerous", "extremely old"], 1],
  ["C1", "choice", "vocab", "The plan was ___ at the last minute.", ["scrapped", "scrap", "scrapping", "scrapes"], 0],
  ["C1", "fix", "usage", "Which sentence is correct?", ["At the end of the day, results matter.", "In the end of the day, results matter.", "At the final of the day, results matter.", "By the end of day, results matter."], 0],
  ["C1", "fix", "grammar", "Which sentence is correct?", ["Had she been warned, she would have acted.", "Had she been warn, she would have acted.", "If she was warned, she would have acted.", "Had she been warned, she would act."], 0],
  ["C1", "listen", "listening", "Listen and choose the sentence you hear.", ["The committee's decision was far from unanimous.", "The committee's decision was quite unanimous.", "The committee's decision was far from ruinous.", "The committee's decisions were far from unanimous."], 0, "The committee's decision was far from unanimous."],
  ["C1", "visual", "visual", "This symbol represents:", ["justice", "money", "time", "power"], 0, "⚖️"],
  ["A1", "read", "reading", "Where does Tom work?", ["In a school", "In a shop", "In a hospital", "At home"], 1, "Tom works in a small shop. He opens it at nine and closes it at six."],
  ["A1", "read", "reading", "What does Ana like?", ["Tea", "Coffee", "Juice", "Milk"], 2, "Ana has breakfast at seven. She eats bread and drinks orange juice. She does not like coffee."],
  ["A2", "read", "reading", "Why is Sara tired?", ["She worked late", "She ran in the morning", "She did not eat", "She woke up early for a trip"], 3, "Sara woke up at five because her train to Madrid left at six. Now she is on the train and she is very tired."],
  ["A2", "read", "reading", "What will they do on Saturday?", ["Play football", "Go to the beach", "Visit a museum", "Stay home"], 1, "It is sunny this weekend, so Leo and Mia will not stay home. On Saturday they will take the bus to the beach."],
  ["B1", "read", "reading", "What is the writer's main point?", ["Cities are too noisy", "Cycling is faster than driving downtown", "Cars are cheap", "People hate buses"], 1, "I used to drive to work, but traffic was terrible. Last year I bought a bike, and now the trip takes fifteen minutes instead of forty. I also feel healthier."],
  ["B1", "read", "reading", "What happened to the meeting?", ["It was cancelled", "It was moved to Friday", "It started early", "It was held online today"], 1, "Dear team, because the manager is travelling, Wednesday's meeting cannot take place. We will meet on Friday at the same time instead. Please send your reports before then."],
  ["B2", "read", "reading", "What does the author suggest?", ["Remote work always fails", "Flexibility matters more than location", "Offices should close", "Salaries are the only factor"], 1, "Although many companies insist on returning to the office, surveys suggest that employees value flexibility more than the place itself. Those who can choose when to come in report higher satisfaction."],
  ["B2", "read", "reading", "What can be inferred about the project?", ["It finished early", "It ran over budget", "It was never started", "It was a total success"], 1, "The bridge opened in March, six months behind schedule. Officials admitted that the final cost was nearly double the original estimate, though they insisted the delay was unavoidable."],
  ["C1", "read", "reading", "What is the author's attitude toward the new policy?", ["Enthusiastic", "Sceptical", "Indifferent", "Hostile"], 1, "Proponents herald the policy as a breakthrough, yet its provisions remain vague and its funding uncertain. One might reasonably wait for evidence before declaring it a success."],
  ["C1", "read", "reading", "What does 'it' most likely refer to in the last sentence?", ["The data", "The theory", "The experiment", "The funding"], 1, "The theory had been dismissed for decades. When new measurements finally confirmed its predictions, the scientists who once mocked it quietly revised their positions."],
]);

// ── Català ─────────────────────────────────────────────────────────────────────

export const PLACEMENT_CA: PlacementItem[] = build("ca", [
  // A1
  ["A1", "choice", "grammar", "Jo ___ de Barcelona.", ["sóc", "ets", "és", "som"], 0],
  ["A1", "choice", "vocab", "L'antònim de 'gran' és ___.", ["petit", "alt", "llarg", "ample"], 0],
  ["A1", "choice", "grammar", "Ahir ___ al cinema.", ["vaig anar", "vaig anat", "anar", "vaig"], 0],
  ["A1", "fix", "grammar", "Quina frase és correcta?", ["Jo tinc dos germans.", "Jo tinc dues germans.", "Jo soc dos germans.", "Jo té dos germans."], 0],
  ["A1", "listen", "listening", "Escolta i tria la frase que sents.", ["Tinc un gat negre.", "Tinc un gos negre.", "Tinc un gat verd.", "Tinc una gata negra."], 0, "Tinc un gat negre."],
  ["A1", "listen", "listening", "Escolta i tria la frase que sents.", ["La cadira és a la cuina.", "La taula és a la cuina.", "La cadira és al bany.", "La cadira és a la sala."], 0, "La cadira és a la cuina."],
  ["A1", "visual", "visual", "Com es diu?", ["poma", "pera", "taronja", "pa"], 0, "🍎"],
  ["A1", "fix", "grammar", "Quina frase és correcta?", ["Jo sóc estudiant.", "Jo ets estudiant.", "Jo és estudiant.", "Jo som estudiant."], 0],
  // A2
  ["A2", "choice", "grammar", "Jo ___ aprendre català.", ["vull", "vulc", "vol", "volen"], 0],
  ["A2", "choice", "vocab", "Ella ___ els ulls blaus.", ["té", "és", "fa", "va"], 0],
  ["A2", "choice", "usage", "___ molt el cafè.", ["M'agrada", "Em gusta", "Jo agrado", "Me gusta"], 0],
  ["A2", "choice", "grammar", "Ahir ___ a casa a les deu.", ["vaig arribar", "arribava", "arribo", "arribaré"], 0],
  ["A2", "fix", "usage", "Quina frase és natural?", ["Fa molt fred avui.", "Fa molta fred avui.", "Fa molt frio avui.", "Té molt fred avui."], 0],
  ["A2", "fix", "grammar", "Quina frase és correcta?", ["Els meus pares viuen a Girona.", "Els meus pares viu a Girona.", "Els meus pares vivim a Girona.", "Els meus pares vius a Girona."], 0],
  ["A2", "listen", "listening", "Escolta i tria la frase que sents.", ["Vull un cafè amb llet, si us plau.", "Vull un té amb llet, si us plau.", "Vull un cafè sense llet, si us plau.", "Vull un cafè amb pa, si us plau."], 0, "Vull un cafè amb llet, si us plau."],
  ["A2", "visual", "visual", "Quin temps fa?", ["Fa sol.", "Plou.", "Neva.", "Fa vent."], 1, "🌧️"],
  // B1
  ["B1", "choice", "grammar", "Si ___ més temps, viatjaria.", ["tingués", "tindria", "tinc", "tindré"], 0],
  ["B1", "choice", "grammar", "Visc aquí ___ 2019.", ["des de", "durant", "fa", "des"], 0],
  ["B1", "choice", "vocab", "Ens hem ___ a les vuit al bar.", ["quedat", "trobat", "vist", "mirat"], 0],
  ["B1", "choice", "usage", "'Doncs' en català sol significar:", ["encara", "llavors / per tant", "mai", "tanmateix"], 1],
  ["B1", "fix", "grammar", "Quina frase és correcta?", ["Encara no he acabat els deures.", "Encara no he acabat els deures jo.", "Encara no acabat els deures.", "Encara no he acabar els deures."], 0],
  ["B1", "fix", "grammar", "Quina frase és correcta?", ["Espero que surti bé el teu examen.", "Espero que sortirà bé el teu examen.", "Espero que sortís bé el teu examen.", "Espero que surtir bé el teu examen."], 0],
  ["B1", "listen", "listening", "Escolta i tria la frase que sents.", ["Ahir vaig veure una pel·lícula molt bona.", "Ahir vaig veure una pel·lícula molt dolenta.", "Demà vaig veure una pel·lícula molt bona.", "Ahir vaig llegir una pel·lícula molt bona."], 0, "Ahir vaig veure una pel·lícula molt bona."],
  ["B1", "visual", "visual", "Què mostra?", ["un calendari", "un mapa", "un llibre", "un rellotge"], 0, "📅"],
  // B2
  ["B2", "choice", "grammar", "Per l'any que ve, ja ___ aquí durant una dècada.", ["hauré treballat", "treballaré", "treballo", "treballava"], 0],
  ["B2", "choice", "grammar", "Li vaig demanar que ___ la finestra.", ["tanqués", "tanco", "tancaria", "tancat"], 0],
  ["B2", "choice", "vocab", "'Fer un seguiment' vol dir:", ["abandonar-ho", "fer el seguiment / recordar", "accelerar", "cancel·lar"], 1],
  ["B2", "choice", "usage", "En una reunió, la frase més natural és:", ["Vull que tu facis això.", "M'agradaria que t'encarreguessis d'això.", "Jo vull tu fer això.", "Vull que fas això."], 1],
  ["B2", "fix", "grammar", "Quina frase és correcta?", ["Si hagués sabut, hauria vingut.", "Si hagués sabut, vindria.", "Si sabia, hauria vingut.", "Si hauria sabut, hauria vingut."], 0],
  ["B2", "fix", "grammar", "Quina frase és correcta?", ["Malgrat la pluja, vam sortir a caminar.", "Malgrat la pluja, sortim a caminar ahir.", "Per la pluja, vam sortir a caminar.", "Malgrat la pluja, vam sortir caminar."], 0],
  ["B2", "listen", "listening", "Escolta i tria la frase que sents.", ["Han arribat tard perquè hi havia molt trànsit.", "Han arribat aviat perquè hi havia molt trànsit.", "Han arribat tard perquè no hi havia trànsit.", "Han sortit tard perquè hi havia molt trànsit."], 0, "Han arribat tard perquè hi havia molt trànsit."],
  ["B2", "visual", "visual", "Què està passant?", ["Discuteixen.", "Es donen la mà.", "Corren.", "Dormen."], 1, "🤝"],
  // C1
  ["C1", "choice", "grammar", "Si hagués estudiat més, ___.", ["aprovaria", "hauria aprovat", "aproveria", "aprovés"], 1],
  ["C1", "choice", "grammar", "Espero que ___ bé el teu examen.", ["sortís", "sorti", "surti", "surtirà"], 2],
  ["C1", "choice", "vocab", "Una 'objecció justa' és una cosa:", ["completament errònia", "raonable / vàlida", "injusta", "avorrida"], 1],
  ["C1", "choice", "usage", "Va ser una decisió ___ polèmica.", ["força", "forçada", "forçar", "forces"], 0],
  ["C1", "fix", "usage", "Quina frase és correcta?", ["Al cap i a la fi, els resultats importen.", "A la fi del final, els resultats importen.", "Al final del dia, els resultats importen.", "Al cap de la fi, els resultats importen."], 0],
  ["C1", "fix", "grammar", "Quina frase és correcta?", ["Va dir que vindria, però no va venir.", "Va dir que vindrà, però no va venir.", "Va dir que vindria, però no ve.", "Va dir que ve, però no va venir."], 0],
  ["C1", "listen", "listening", "Escolta i tria la frase que sents.", ["La reunió ha estat força productiva, tot i les discrepàncies.", "La reunió ha estat poc productiva, tot i les discrepàncies.", "La reunió ha estat força productiva, sense discrepàncies.", "La reunió ha estat força costosa, tot i les discrepàncies."], 0, "La reunió ha estat força productiva, tot i les discrepàncies."],
  ["C1", "visual", "visual", "Aquest símbol representa:", ["la justícia", "els diners", "el temps", "el poder"], 0, "⚖️"],
  ["A1", "read", "reading", "On treballa en Pau?", ["En una escola", "En una botiga", "En un hospital", "A casa"], 1, "En Pau treballa en una botiga petita. L'obre a les nou i la tanca a les sis."],
  ["A1", "read", "reading", "Què li agrada a l'Anna?", ["El te", "El cafè", "El suc", "La llet"], 2, "L'Anna esmorza a les set. Menja pa i beu suc de taronja. No li agrada el cafè."],
  ["A2", "read", "reading", "Per què està cansada la Sara?", ["Va treballar fins tard", "Va córrer al matí", "No va menjar", "Es va llevar d'hora per fer un viatge"], 3, "La Sara es va llevar a les cinc perquè el tren cap a Madrid sortia a les sis. Ara és al tren i està molt cansada."],
  ["A2", "read", "reading", "Què faran dissabte?", ["Jugar a futbol", "Anar a la platja", "Visitar un museu", "Quedar-se a casa"], 1, "Aquest cap de setmana farà sol, així que en Leo i la Mia no es quedaran a casa. Dissabte agafaran l'autobús per anar a la platja."],
  ["B1", "read", "reading", "Quina és la idea principal de l'autor?", ["Les ciutats fan massa soroll", "La bici és més ràpida que el cotxe al centre", "Els cotxes són barats", "La gent odia els autobusos"], 1, "Abans anava a la feina en cotxe, però el trànsit era terrible. L'any passat em vaig comprar una bicicleta i ara el trajecte dura quinze minuts en lloc de quaranta. A més, em sento més sa."],
  ["B1", "read", "reading", "Què ha passat amb la reunió?", ["S'ha cancel·lat", "S'ha mogut a divendres", "Ha començat abans", "Es farà en línia avui"], 1, "Benvolgut equip, com que el director és de viatge, la reunió de dimecres no es pot fer. Ens veurem divendres a la mateixa hora. Envieu els informes abans."],
  ["B2", "read", "reading", "Què suggereix l'autora?", ["El teletreball sempre fracassa", "La flexibilitat importa més que el lloc", "Les oficines han de tancar", "El sou és l'únic factor"], 1, "Tot i que moltes empreses insisteixen a tornar a l'oficina, les enquestes indiquen que els empleats valoren més la flexibilitat que el lloc en si. Qui pot triar quan hi va declara una satisfacció més alta."],
  ["B2", "read", "reading", "Què es pot deduir del projecte?", ["Va acabar abans de temps", "Va superar el pressupost", "Mai no es va començar", "Va ser un èxit total"], 1, "El pont es va inaugurar al març, sis mesos tard. Els responsables van admetre que el cost final era gairebé el doble de l'estimat, tot i que van assegurar que el retard era inevitable."],
  ["C1", "read", "reading", "Quina actitud té l'autor envers la nova política?", ["Entusiasta", "Escèptica", "Indiferent", "Hostil"], 1, "Els partidaris la presenten com un gran avenç, però les mesures continuen sent vagues i el finançament, incert. Seria raonable esperar proves abans de declarar-la un èxit."],
  ["C1", "read", "reading", "A què es refereix «la» a l'última frase?", ["Les dades", "La teoria", "L'experiment", "El finançament"], 1, "Durant dècades, la teoria havia estat descartada. Quan unes mesures noves en van confirmar les prediccions, els científics que se n'havien burlat van revisar en silenci les seves posicions."],
]);

export function bankFor(lang: "en" | "ca"): PlacementItem[] {
  return lang === "ca" ? PLACEMENT_CA : PLACEMENT_EN;
}
