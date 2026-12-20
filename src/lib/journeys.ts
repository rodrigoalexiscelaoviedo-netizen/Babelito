/**
 * Recorridos por tema: encadenan situaciones en un camino guiado de varios días.
 * Sin tablas nuevas: el avance sale de `situation_progress`. Lógica pura y testeable.
 */
import type { SituationSteps } from "./situations";
import { isComplete } from "./situations";

export interface Journey {
  id: string;
  /** Ids de situaciones (sin el prefijo `ca-`), en orden. */
  rooms: string[];
  /** Nombre de un ícono de lucide-react. */
  icon: string;
  title: { en: string; ca: string };
  blurb: { en: string; ca: string };
}

export const JOURNEYS: Journey[] = [
  {
    id: "work",
    rooms: ["job-interview", "phone-calls", "work-meetings", "remote-work"],
    icon: "Briefcase",
    title: { en: "Land and shine at work", ca: "Aconsegueix feina i brilla" },
    blurb: { en: "From the interview to running meetings, in four rooms.", ca: "De l'entrevista a dirigir reunions, en quatre sales." },
  },
  {
    id: "travel",
    rooms: ["airport", "transport", "hotel", "restaurant", "tourist"],
    icon: "Plane",
    title: { en: "Travel without stress", ca: "Viatja sense estrès" },
    blurb: { en: "Airport, getting around, sleeping and eating out.", ca: "Aeroport, moure's, dormir i menjar fora." },
  },
  {
    id: "new-city",
    rooms: ["renting-home", "moving-home", "bank", "shopping", "making-friends"],
    icon: "House",
    title: { en: "Settle in a new city", ca: "Instal·la't en una ciutat nova" },
    blurb: { en: "Find a home, sort the paperwork and make friends.", ca: "Troba casa, resol els tràmits i fes amistats." },
  },
  {
    id: "daily",
    rooms: ["health", "gym", "complaints", "first-date"],
    icon: "Heart",
    title: { en: "Everyday life, with confidence", ca: "El dia a dia, amb confiança" },
    blurb: { en: "Doctor, gym, complaints and a first date.", ca: "Metge, gimnàs, queixes i una primera cita." },
  },
];

/** Id real de la sala en el idioma de aprendizaje. */
export function roomId(base: string, lang: string | null | undefined): string {
  return lang === "ca" ? `ca-${base}` : base;
}

export interface JourneyProgress {
  total: number;
  done: number;
  /** Índice de la sala por la que seguir (la primera no terminada), o -1 si terminó. */
  nextIdx: number;
  percent: number;
}

export function journeyProgress(j: Journey, lang: string | null | undefined, progress: Record<string, { steps?: SituationSteps } | undefined>): JourneyProgress {
  let done = 0;
  let nextIdx = -1;
  j.rooms.forEach((base, i) => {
    const steps = progress[roomId(base, lang)]?.steps;
    if (isComplete(steps)) done++;
    else if (nextIdx === -1) nextIdx = i;
  });
  return { total: j.rooms.length, done, nextIdx, percent: Math.round((done / j.rooms.length) * 100) };
}
