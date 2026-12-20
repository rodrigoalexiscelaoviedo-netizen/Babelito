import { describe, expect, it } from "vitest";
import { answerMatches, answerSimilarity } from "../lib/answerMatch";

describe("answerMatches", () => {
  it("acepta igual sin importar mayúsculas, puntuación y apóstrofos", () => {
    expect(answerMatches("im just looking, thanks", "I'm just looking, thanks.")).toBe(true);
  });
  it("rechaza vacío y respuestas sin relación", () => {
    expect(answerMatches("", "How much is this?")).toBe(false);
    expect(answerMatches("banana", "How much is this?")).toBe(false);
  });
  it("tolera un detalle chico en frases largas, no en cortas", () => {
    expect(answerMatches("could you tell me where the station is", "Could you tell me where the station is?")).toBe(true);
    expect(answerMatches("how much this", "How much is this?")).toBe(false);
  });
  it("penaliza escribir de más", () => {
    expect(answerSimilarity("how much is this and many other words here", "How much is this?")).toBeLessThan(0.8);
  });
});
