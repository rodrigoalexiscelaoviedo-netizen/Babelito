/**
 * Detective de errores: frases con un error típico de hispanohablantes. La
 * persona toca la palabra que está mal. `wrong` es el índice (en palabras) del
 * error; `fix` es la palabra correcta y `tip` la explicación corta en español.
 */
export interface DetectiveItem {
  text: string;
  wrong: number;
  fix: string;
  tip: string;
}

export const DETECTIVE: DetectiveItem[] = [
  { text: "She have two brothers and a sister.", wrong: 1, fix: "has", tip: "Con he, she e it el verbo lleva -s: she has." },
  { text: "I am agree with you on that point.", wrong: 1, fix: "(nada)", tip: "Agree ya es verbo: I agree, sin am." },
  { text: "We discussed about the budget yesterday.", wrong: 2, fix: "(nada)", tip: "Discuss no lleva about: we discussed the budget." },
  { text: "He explained me the new process.", wrong: 2, fix: "to me", tip: "Explain something to someone: he explained the process to me." },
  { text: "I have 35 years and I live in Barcelona.", wrong: 1, fix: "am", tip: "La edad va con be: I am 35." },
  { text: "Yesterday I go to the office by bike.", wrong: 2, fix: "went", tip: "Pasado simple con yesterday: I went." },
  { text: "The people is very friendly here.", wrong: 2, fix: "are", tip: "People es plural: people are." },
  { text: "I'm working here since 2020.", wrong: 0, fix: "I've been", tip: "Con since se usa el present perfect: I've been working here since 2020." },
  { text: "Can you borrow me your charger?", wrong: 2, fix: "lend", tip: "Lend es prestar a alguien; borrow es pedir prestado." },
  { text: "It depends of the client.", wrong: 2, fix: "on", tip: "Depend on, no of." },
  { text: "I want that you call me tomorrow.", wrong: 2, fix: "you to", tip: "Want someone to do something: I want you to call me." },
  { text: "She is married with a doctor.", wrong: 3, fix: "to", tip: "Married to someone." },
  { text: "I didn't went to the meeting.", wrong: 2, fix: "go", tip: "Después de didn't, el verbo va en base: didn't go." },
  { text: "There are many informations in the report.", wrong: 3, fix: "information", tip: "Information es incontable: much information, sin -s." },
  { text: "I look forward to hear from you.", wrong: 4, fix: "hearing", tip: "Look forward to + -ing: look forward to hearing." },
  { text: "He is more taller than his father.", wrong: 2, fix: "(nada)", tip: "Taller ya es comparativo: he is taller." },
  { text: "Do you know where is the station?", wrong: 4, fix: "the station is", tip: "En preguntas indirectas no se invierte: where the station is." },
  { text: "I need to make my homework tonight.", wrong: 3, fix: "do", tip: "Se dice do homework, no make." },
  { text: "We arrived to Madrid at midnight.", wrong: 2, fix: "in", tip: "Arrive in una ciudad, arrive at un lugar concreto." },
  { text: "My boss said me to wait.", wrong: 2, fix: "told", tip: "Tell someone; say something: my boss told me to wait." },
  { text: "I'm boring in this meeting.", wrong: 1, fix: "bored", tip: "Bored es cómo te sientes; boring es lo que aburre." },
  { text: "Please tell me if you have any doubt.", wrong: 7, fix: "questions", tip: "Para consultas se dice any questions; doubt es más bien desconfianza." },
  { text: "The meeting is in Monday morning.", wrong: 3, fix: "on", tip: "On con días: on Monday morning." },
  { text: "I have seen him last week.", wrong: 1, fix: "saw", tip: "Con last week (tiempo terminado) va pasado simple: I saw him." },
  { text: "I will call you when I will arrive.", wrong: 6, fix: "(nada)", tip: "Después de when no va will: when I arrive." },
  { text: "She works as a teacher since ten years.", wrong: 5, fix: "for", tip: "Con un periodo de tiempo va for: for ten years (y has worked)." },
];
