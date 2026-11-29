/**
 * Tres objetivos por situación: dan a la llamada un propósito claro y algo que
 * tachar. Solo inglés; sin objetivos, la llamada funciona igual.
 */
export const LIVE_GOALS: Record<string, [string, string, string]> = {
  "job-interview": ["Introduce yourself and your experience", "Describe one strength with an example", "Ask the interviewer a question"],
  shopping: ["Ask for a size or colour", "Ask the price", "Say whether you'll buy it and how you'll pay"],
  transport: ["Ask which bus goes to your destination", "Buy a ticket", "Ask where to get off"],
  airport: ["Check in and say where you're flying", "Ask for the seat you want", "Solve the problem before boarding"],
  tourist: ["Ask for directions", "Ask about opening times", "Ask for a place to eat"],
  restaurant: ["Ask for a table", "Order food and a drink", "Ask for the bill"],
  hotel: ["Check in with your booking", "Ask about breakfast", "Explain a problem with your room"],
  health: ["Explain your symptoms", "Say how long you've had them", "Ask what you should do"],
  "making-friends": ["Introduce yourself", "Find something you have in common", "Suggest a plan to meet again"],
  "phone-calls": ["Say who you are and why you're calling", "Ask to change your appointment", "Confirm the new day and time"],
  "work-meetings": ["Explain your plan", "Disagree politely with a concern", "Agree on the next steps"],
  "renting-home": ["Ask about the price and bills", "Ask about the contract", "Arrange a viewing or the next step"],
  bank: ["Say you want to open an account", "Ask about fees", "Explain a problem with your card"],
  gym: ["Ask about membership prices", "Ask about opening hours or classes", "Ask for help with a machine"],
  "moving-home": ["Ask for internet at your new address", "Compare or ask about the plan", "Change the installation appointment"],
  complaints: ["Explain what happened with your order", "Say how it affected you, politely", "Ask for a solution"],
  "first-date": ["Ask about their interests", "Share something about yourself", "Suggest meeting again"],
  "remote-work": ["Report a tech problem and fix it", "Share your plan", "Agree on a time across time zones"],
};

export function goalsFor(situationId: string): string[] {
  return LIVE_GOALS[situationId] ?? [];
}

/**
 * Qué objetivos ya se cumplieron, mirando la conversación (por el coach de texto).
 * Reemplaza a la herramienta mark_goal de la llamada: con herramientas, el modelo de
 * voz repetía su respuesta entera después de cada llamada a una herramienta.
 */
export async function checkGoals(transcript: string, goals: string[], done: number[]): Promise<number[]> {
  const pending = goals.map((g, i) => ({ g, i })).filter((x) => !done.includes(x.i));
  if (!pending.length || !transcript.trim()) return done;
  const { askCoach } = await import("./claude");
  const { tryParseAiJson } = await import("./json");
  const raw = await askCoach({
    json: true,
    system:
      "You check a language learner's voice call against their goals. A goal counts only if the LEARNER (lines starting with L:) clearly did it, even with small mistakes. " +
      'Reply ONLY with JSON: {"done":[numbers of the goals achieved, from the list]}',
    messages: [
      {
        role: "user",
        content: `Goals:\n${pending.map((x) => `${x.i + 1}) ${x.g}`).join("\n")}\n\nCall:\n${transcript.slice(-6000)}`,
      },
    ],
    maxTokens: 120,
    temperature: 0,
  });
  const parsed = tryParseAiJson(raw) as { done?: unknown } | null;
  const nums = Array.isArray(parsed?.done) ? parsed!.done : [];
  const found = nums
    .map((n) => Number(n) - 1)
    .filter((i) => Number.isInteger(i) && i >= 0 && i < goals.length);
  return [...new Set([...done, ...found])].sort((a, b) => a - b);
}
