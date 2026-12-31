import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { generateSummary } from "./ai-summary";

const current = {
  temperature: 10.1,
  humidity: 67,
  wind_speed: 27,
  condition: "noros",
};
const SABLON = "Cer noros, 10.1°C. Umiditate 67%, vânt 27 km/h.";

function raspunsGemini(text: string) {
  return new Response(
    JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }),
    { status: 200 },
  );
}

describe("generateSummary", () => {
  const fetchMock = vi.fn();
  let logErori: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("GOOGLE_API_KEY", "cheie-de-test");
    vi.stubEnv("GEMINI_MODEL", "");
    vi.stubEnv("AI_API_KEY", "");
    logErori = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("foloseste raspunsul Gemini", async () => {
    fetchMock.mockResolvedValue(
      raspunsGemini('{"summary":"E înnorat.","recommendation":"Ia o geacă."}'),
    );
    const rezultat = await generateSummary(current);
    expect(rezultat.summary).toBe("E înnorat.");
    expect(rezultat.recommendation).toBe("Ia o geacă.");
  });

  it("trimite cheia in header, nu in adresa", async () => {
    fetchMock.mockResolvedValue(raspunsGemini("{}"));
    await generateSummary(current);
    const [url, optiuni] = fetchMock.mock.calls[0];
    expect(url).not.toContain("cheie-de-test");
    expect(optiuni.headers["x-goog-api-key"]).toBe("cheie-de-test");
  });

  it("nu cere modelul retras gemini-2.0-flash", async () => {
    fetchMock.mockResolvedValue(raspunsGemini("{}"));
    await generateSummary(current);
    expect(fetchMock.mock.calls[0][0]).not.toContain("gemini-2.0-flash");
  });

  it("GEMINI_MODEL inlocuieste modelul implicit", async () => {
    vi.stubEnv("GEMINI_MODEL", "gemini-viitor");
    fetchMock.mockResolvedValue(raspunsGemini("{}"));
    await generateSummary(current);
    expect(fetchMock.mock.calls[0][0]).toContain("/gemini-viitor:");
  });

  it("la eroare HTTP foloseste sablonul si scrie codul in log", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ error: { status: "NOT_FOUND" } }), {
        status: 404,
      }),
    );
    const rezultat = await generateSummary(current);
    expect(rezultat.summary).toBe(SABLON);
    expect(logErori).toHaveBeenCalledWith(
      expect.stringContaining("HTTP 404 NOT_FOUND"),
    );
  });

  it("fara cheie foloseste sablonul, fara cerere in retea", async () => {
    vi.stubEnv("GOOGLE_API_KEY", "");
    const rezultat = await generateSummary(current);
    expect(rezultat.summary).toBe(SABLON);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
