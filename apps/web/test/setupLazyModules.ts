import { readFileSync } from "node:fs";
import { expect } from "vitest";
import { loadFamousDecks } from "../src/game/loadFamousDecks";
import { loadDictionary } from "../src/i18n/loadDictionary";
import { DEFAULT_LOCALE, LOCALES } from "../src/i18n/locales";

const { testPath } = expect.getState();
const isLocalized = testPath === undefined || /locale|translat|dictionar/i.test(readFileSync(testPath, "utf8"));

await Promise.all([...(isLocalized ? LOCALES : [DEFAULT_LOCALE]).map(loadDictionary), loadFamousDecks()]);
