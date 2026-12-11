import { mkdir, writeFile } from "node:fs/promises";

const apiKey = process.env.API_FOOTBALL_KEY;
if (!apiKey) {
  console.log("API_FOOTBALL_KEY não configurada. A verificação foi ignorada.");
  process.exit(0);
}

const response = await fetch("https://v3.football.api-sports.io/leagues?current=true", {
  headers: { "x-apisports-key": apiKey }
});
if (!response.ok) throw new Error(`API-Football respondeu HTTP ${response.status}`);

const payload = await response.json();
if (payload.errors && Object.keys(payload.errors).length) {
  throw new Error("A API devolveu erros: " + JSON.stringify(payload.errors));
}
if (!Array.isArray(payload.response)) {
  throw new Error("Resposta inesperada: lista de competições em falta.");
}

const competitions = payload.response.map((item) => {
  const league = item.league || {};
  const seasons = Array.isArray(item.seasons) ? item.seasons : [];
  const active = seasons.filter((season) => season.current);
  const coverage = item.seasons?.find((season) => season.current)?.coverage || {};
  return {
    id: league.id,
    name: league.name || "Competição sem nome",
    country: item.country?.name || "País não indicado",
    type: league.type || "unknown",
    currentSeasons: active.map((season) => season.year),
    coverage: {
      players: coverage.players === true,
      standings: coverage.standings === true,
      fixtures: coverage.fixtures || {}
    }
  };
}).filter((item) => Number.isInteger(item.id));

competitions.sort((a, b) =>
  a.country.localeCompare(b.country) || a.name.localeCompare(b.name)
);

const output = {
  source: "API-Football",
  fetchedAt: new Date().toISOString(),
  status: "coverage_discovery_only",
  totalCompetitions: competitions.length,
  competitionsWithPlayerCoverage: competitions.filter((item) => item.coverage.players).length,
  note: "Este ficheiro mapeia cobertura. Não representa plantéis completos nem aplica transferências.",
  competitions
};

await mkdir("data", { recursive: true });
await writeFile("data/api-football-coverage.json", JSON.stringify(output, null, 2) + "\n");
console.log(`Cobertura guardada: ${competitions.length} competições; ${output.competitionsWithPlayerCoverage} indicam dados de jogadores.`);
