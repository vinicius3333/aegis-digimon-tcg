import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import type { CustomCardFacts } from "@aegis/shared/customCards/CustomCardFacts";
import { checkAuthorFormats } from "#api/customCards/formats/checkAuthorFormats";
import { checkOfficialFormats } from "#api/customCards/formats/checkOfficialFormats";
import { FormatSupport } from "#api/customCards/formats/FormatCheck";
import { listUnreadTexts } from "#api/customCards/formats/listUnreadTexts";
import { summarizeFormats } from "#api/customCards/formats/summarizeFormats";

const usage = `pnpm --filter @aegis/api card-formats [--support <level>] [--json <file>] [--texts <file>]

  List the text formats of official cards and of authorTexts.ts, and say which ones the custom card editor reads.
  --support  list the formats of one level: ${Object.values(FormatSupport)
    .map(({ value }) => value)
    .join(", ")}
  --json     write every format with its official text, script and variations to a file
  --texts    list only the sentences that the editor does not read in a JSON array of custom card facts`;

const { values: options } = parseArgs({
  options: {
    support: { type: "string" },
    json: { type: "string" },
    texts: { type: "string" },
    help: { type: "boolean" },
  },
});

const resolvePath = (path: string) => resolve(process.env.INIT_CWD ?? process.cwd(), path);

if (options.help) {
  process.stdout.write(`${usage}\n`);
} else if (options.texts) {
  const cards = JSON.parse(readFileSync(resolvePath(options.texts), "utf8")) as Partial<CustomCardFacts>[];
  const unread = await listUnreadTexts(cards);
  process.stdout.write(`${[...unread, `${unread.length} sentences not understood`].join("\n")}\n`);
} else {
  const checks = [...(await checkOfficialFormats({ part: 1, parts: 1 })), ...(await checkAuthorFormats())];
  const { formats, understood, withValues, varied, variations, faithful } = summarizeFormats(checks);
  const listed = checks
    .filter(({ support }) => support === options.support)
    .sort((first, second) => second.cardIds.length - first.cardIds.length)
    .map(({ cardIds, section, text }) => `${cardIds.length}\t${cardIds[0]}\t${section}\t${text.replace(/\s+/g, " ")}`);
  const lines = [
    ...listed,
    `${formats} formats, ${understood} understood`,
    `${withValues} understood formats have names, numbers or colors to change, ${varied} accept two variations`,
    `${variations} variations tried, ${faithful} match the official script value by value`,
  ];
  process.stdout.write(`${lines.join("\n")}\n`);
  if (options.json) {
    writeFileSync(resolvePath(options.json), JSON.stringify(checks, null, 2));
  }
}
