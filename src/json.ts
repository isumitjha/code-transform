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

class InvalidJson extends Error {
    readonly index: number;

    constructor(message: string, index: number) {
        super(message);
        this.index = index;
    }
}

const SPACE = /[ \t\n\r]*/y;
const NUMBER = /-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?/y;
const LITERAL = /true|false|null/y;
const ESCAPE = /\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4})/y;

/**
 * Lays out JSON with `indent` per level, or on one line if `indent` is empty. It re-indents the
 * tokens instead of parsing them into values, so numbers, string escapes and key order stay
 * exactly as written. Whitespace around the JSON is kept, and line breaks are CRLF if the
 * selection has any, so JSON that is already laid out does not change.
 */
export function formatJson(text: string, indent: string): Result {
    const start = text.length - text.trimStart().length;
    const end = text.trimEnd().length;
    if (start >= end) return { ok: true, text };
    try {
        const eol = text.includes("\r\n") ? "\r\n" : "\n";
        const json = reindent(text.slice(0, end), start, indent, eol);
        return { ok: true, text: text.slice(0, start) + json + text.slice(end) };
    } catch (error) {
        if (!(error instanceof InvalidJson)) throw error;
        const lines = text.slice(0, error.index).split(/\r\n|\r|\n/);
        const column = (lines.at(-1) ?? "").length + 1;
        return {
            ok: false,
            message: `Not valid JSON at line ${lines.length}, column ${column} of the selection: ${error.message}.`,
        };
    }
}

export function minifyJson(text: string): Result {
    return formatJson(text, "");
}

// Reads the JSON in `text` from `from` to the end. Open brackets are kept on a stack rather than
// handled by recursion, so deeply nested input cannot overflow the call stack.
function reindent(text: string, from: number, indent: string, eol: string): string {
    const closers: string[] = [];
    let expect: "value" | "key" | "next" = "value";
    let pos = from;
    let out = "";
    const newline = () => (indent === "" ? "" : eol + indent.repeat(closers.length));
    const read = (pattern: RegExp): string | undefined => {
        pattern.lastIndex = pos;
        const match = pattern.exec(text);
        if (match) pos = pattern.lastIndex;
        return match?.[0];
    };
    const readString = (): string => {
        const begin = pos;
        pos++;
        while (pos < text.length) {
            const code = text.charCodeAt(pos);
            if (code === 0x22) {
                pos++;
                return text.slice(begin, pos);
            }
            if (code === 0x5c) {
                if (read(ESCAPE) === undefined)
                    throw new InvalidJson("invalid escape sequence", pos);
            } else if (code < 0x20) {
                throw new InvalidJson("line break or control character in a string", pos);
            } else {
                pos++;
            }
        }
        throw new InvalidJson("string is not closed", begin);
    };

    while (true) {
        read(SPACE);
        const char = text[pos];
        if (expect === "next") {
            const close = closers.at(-1);
            if (close === undefined) {
                if (char === undefined) return out;
                throw new InvalidJson("unexpected text after the end of the JSON", pos);
            }
            if (char === ",") {
                pos++;
                out += `,${newline()}`;
                expect = close === "}" ? "key" : "value";
            } else if (char === close) {
                pos++;
                closers.pop();
                out += newline() + close;
            } else {
                throw new InvalidJson(`expected "," or "${close}"`, pos);
            }
        } else if (expect === "key") {
            if (char !== '"')
                throw new InvalidJson("expected a property name in double quotes", pos);
            out += readString();
            read(SPACE);
            if (text[pos] !== ":") throw new InvalidJson('expected ":"', pos);
            pos++;
            out += indent === "" ? ":" : ": ";
            expect = "value";
        } else if (char === "{" || char === "[") {
            const close = char === "{" ? "}" : "]";
            pos++;
            read(SPACE);
            if (text[pos] === close) {
                pos++;
                out += char + close;
                expect = "next";
            } else {
                closers.push(close);
                out += char + newline();
                expect = close === "}" ? "key" : "value";
            }
        } else if (char === '"') {
            out += readString();
            expect = "next";
        } else {
            const token = read(NUMBER) ?? read(LITERAL);
            if (token === undefined) throw new InvalidJson("expected a value", pos);
            out += token;
            expect = "next";
        }
    }
}
