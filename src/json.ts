import type { Result } from "./transforms";

/** Escapes text for use inside a JSON string. The surrounding quotes are not added. */
export function escapeJson(text: string): string {
    return JSON.stringify(text).slice(1, -1);
}

// A valid escape sequence, or (captured) a character that a JSON string cannot contain as is.
// biome-ignore lint/suspicious/noControlCharactersInRegex: JSON requires these to be escaped.
const TOKEN = /\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4})|(\\|"|[\u0000-\u001f])/g;

/** Reverses `escapeJson`. A selection that includes the string's quotes is accepted too. */
export function unescapeJson(text: string): Result {
    // The contents of a JSON string cannot start with an unescaped quote, so one there is the
    // string's own opening quote.
    const quoted = text.length >= 2 && text.startsWith('"') && text.endsWith('"');
    const body = quoted ? text.slice(1, -1) : text;
    for (const match of body.matchAll(TOKEN)) {
        const [, invalid] = match;
        if (invalid !== undefined) {
            const position = match.index + (quoted ? 2 : 1);
            return {
                ok: false,
                message: `Not a valid JSON string: ${describe(invalid, position)}`,
            };
        }
    }
    return { ok: true, text: JSON.parse(`"${body}"`) as string };
}

function describe(char: string, position: number): string {
    const where = `at character ${position} of the selection`;
    if (char === "\\") return `the backslash ${where} does not start an escape sequence.`;
    if (char === '"') return `the quote ${where} is not escaped as \\".`;
    return `the line break or other control character ${where} is not escaped.`;
}
