export type HackathonResultRow = {
  title: string;
  devpostUrl: string;
  description: string;
  website: string;
  desiredPrizes: string[];
  tableNumber: string;
};

function parseCsv(text: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = "";
  let inQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];

    if (char === '"') {
      if (inQuotes && next === '"') {
        value += '"';
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (char === "," && !inQuotes) {
      row.push(value);
      value = "";
      continue;
    }

    if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && next === "\n") {
        index += 1;
      }
      row.push(value);
      if (row.some((cell) => cell.trim().length > 0)) {
        rows.push(row);
      }
      row = [];
      value = "";
      continue;
    }

    value += char;
  }

  row.push(value);
  if (row.some((cell) => cell.trim().length > 0)) {
    rows.push(row);
  }

  return rows;
}

function normalizeHeader(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function findColumn(headers: string[], candidates: string[]) {
  return headers.findIndex((header) => candidates.includes(normalizeHeader(header)));
}

export function parseHackathonResultsCsv(text: string): HackathonResultRow[] {
  const [headers, ...rows] = parseCsv(text);
  if (!headers) return [];

  const titleIndex = findColumn(headers, ["submission title"]);
  const urlIndex = findColumn(headers, ["submission url"]);
  const descriptionIndex = findColumn(headers, ["plain description"]);
  const websiteIndex = findColumn(headers, ["website"]);
  const prizesIndex = findColumn(headers, ["desired prizes"]);
  const tableIndex = headers.findIndex((header) =>
    normalizeHeader(header).includes("table number"),
  );

  if (titleIndex < 0 || urlIndex < 0) {
    throw new Error("CSV must include Submission Title and Submission Url columns.");
  }

  return rows
    .map((row) => ({
      title: row[titleIndex]?.trim() ?? "",
      devpostUrl: row[urlIndex]?.trim() ?? "",
      description: row[descriptionIndex]?.trim() ?? "",
      website: row[websiteIndex]?.trim() ?? "",
      desiredPrizes: (row[prizesIndex] ?? "")
        .split(",")
        .map((prize) => prize.trim())
        .filter(Boolean),
      tableNumber: row[tableIndex]?.trim() ?? "",
    }))
    .filter((row) => row.title && row.devpostUrl);
}
