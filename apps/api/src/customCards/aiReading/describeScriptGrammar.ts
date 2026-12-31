import { customScriptGrammar } from "@aegis/shared/customCards/script/customScriptGrammar";
import type {
  ScriptFamily,
  ScriptNumberRange,
  ScriptValueShape,
  ScriptVariant,
} from "@aegis/shared/customCards/script/ScriptGrammar";
import { hiddenScriptKeys } from "#api/customCards/aiReading/hiddenScriptKeys";

type VariantParams = { name: string; variant: ScriptVariant; discriminator?: string };

function describeRange({ min, max }: ScriptNumberRange): string {
  return min === max ? String(min) : `${min}..${max}`;
}

function describeBooleans(booleans: readonly boolean[]): string {
  return booleans.length === 2 ? "bool" : String(booleans[0]);
}

function describeShape({ number, text, values, booleans, nullable, array, family }: ScriptValueShape): string {
  return [
    number && describeRange(number),
    text && `text:${text}`,
    values?.map((value) => `"${value}"`).join("|"),
    booleans && describeBooleans(booleans),
    nullable && "null",
    array && `[${describeShape(array.items)}]{${array.min}..${array.max}}`,
    family && `<${family}>`,
  ]
    .filter(Boolean)
    .join(" | ");
}

function describeVariant({ name, variant: { keys, needs }, discriminator }: VariantParams): string {
  const shapes = Object.entries(keys)
    .filter(([key]) => !hiddenScriptKeys.has(key) && key !== discriminator)
    .map(([key, shape]) => `${key}=${describeShape(shape)}`);
  const needed = needs ? ` !needs ${needs.map((group) => group.join("+")).join(" or ")}` : "";
  return `${name || "*"}: ${shapes.join("; ")}${needed}`;
}

function describeFamily([name, { discriminator, variants }]: [string, ScriptFamily]): string {
  const title = `# ${name}${discriminator ? ` (by ${discriminator})` : ""}`;
  const lines = Object.entries(variants).map(([variantName, variant]) =>
    describeVariant({ name: variantName, variant, discriminator }),
  );
  return [title, ...lines].join("\n");
}

export function describeScriptGrammar(): string {
  return Object.entries(customScriptGrammar.families).map(describeFamily).join("\n\n");
}
