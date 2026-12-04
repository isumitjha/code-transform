import { camelCase, constantCase, kebabCase, pascalCase, snakeCase, titleCase } from "./case";
import { decodeBase64, decodeUrl, encodeBase64, encodeUrl } from "./encoding";
import { escapeJson, unescapeJson } from "./json";
import { sortLines } from "./lines";

/** A transform's answer for input it cannot handle; the message is shown as a warning. */
export type Result = { ok: true; text: string } | { ok: false; message: string };

export type Transform = (text: string) => string | Result;

/** Every command, keyed by its ID without the `codeTransform.` prefix, in package.json order. */
export const TRANSFORMS: Record<string, Transform> = {
    camelCase,
    pascalCase,
    snakeCase,
    constantCase,
    kebabCase,
    titleCase,
    sortLines,
    escapeJson,
    unescapeJson,
    encodeBase64,
    decodeBase64,
    encodeUrl,
    decodeUrl,
};
