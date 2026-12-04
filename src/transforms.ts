import { camelCase, constantCase, kebabCase, pascalCase, snakeCase, titleCase } from "./case";
import { decodeBase64, decodeUrl, encodeBase64, encodeUrl } from "./encoding";
import { escapeJson, formatJson, minifyJson, unescapeJson } from "./json";
import { sortLines } from "./lines";

/** A transform's answer for input it cannot handle; the message is shown as a warning. */
export type Result = { ok: true; text: string } | { ok: false; message: string };

/** `indent` is one level of the editor's indentation, for transforms that lay text out. */
export type Transform = (text: string, indent: string) => string | Result;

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
    formatJson,
    minifyJson,
    encodeBase64,
    decodeBase64,
    encodeUrl,
    decodeUrl,
};
