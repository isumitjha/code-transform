import { describe, expect, it } from "vitest";
import { escapeJson, unescapeJson } from "./json";

describe("escapeJson", () => {
    it("escapes quotes, backslashes and control characters", () => {
        expect(escapeJson('say "hi"')).toBe('say \\"hi\\"');
        expect(escapeJson("C:\\temp")).toBe("C:\\\\temp");
        expect(escapeJson("a\tb\r\nc\nd")).toBe("a\\tb\\r\\nc\\nd");
        expect(escapeJson("\u0000\u001f\b\f")).toBe("\\u0000\\u001f\\b\\f");
    });

    it("leaves other characters as they are", () => {
        expect(escapeJson("café 😀 / ' \u2028")).toBe("café 😀 / ' \u2028");
    });

    it("escapes a lone surrogate instead of writing invalid UTF-16", () => {
        expect(escapeJson("\ud800")).toBe("\\ud800");
    });

    it("returns empty text unchanged", () => {
        expect(escapeJson("")).toBe("");
    });
});

describe("unescapeJson", () => {
    it.each([
        ['say \\"hi\\"', 'say "hi"'],
        ["C:\\\\temp", "C:\\temp"],
        ["a\\tb\\r\\nc\\nd", "a\tb\r\nc\nd"],
        ["\\/\\b\\f", "/\b\f"],
        ["caf\\u00e9 \\uD83D\\uDE00", "café 😀"],
        ["café 😀", "café 😀"],
        ["", ""],
    ])("unescapes %j", (input, text) => {
        expect(unescapeJson(input)).toEqual({ ok: true, text });
    });

    it("accepts the string's surrounding quotes", () => {
        expect(unescapeJson('"line 1\\nline 2"')).toEqual({ ok: true, text: "line 1\nline 2" });
        expect(unescapeJson('""')).toEqual({ ok: true, text: "" });
        expect(unescapeJson('\\"quoted\\"')).toEqual({ ok: true, text: '"quoted"' });
    });

    it.each([
        ["a\\xb", "the backslash at character 2"],
        ["a\\u12", "the backslash at character 2"],
        ["trailing\\", "the backslash at character 9"],
        ['"end\\"', "the backslash at character 5"],
        ['say "hi"', "the quote at character 5"],
        ['"', "the quote at character 1"],
        ['"a" + "b"', "the quote at character 3"],
        ["line 1\nline 2", "control character at character 7"],
        ["line 1\r\nline 2", "control character at character 7"],
        ["a\tb", "control character at character 2"],
    ])("rejects %j", (input, problem) => {
        const result = unescapeJson(input);
        expect(result.ok).toBe(false);
        expect(result).toMatchObject({ message: expect.stringContaining(problem) });
    });

    it("round-trips any text through escapeJson", () => {
        const text = 'line 1\r\nline 2\t"€" \\ 𝄞 \u0000 \ud800 end';
        expect(unescapeJson(escapeJson(text))).toEqual({ ok: true, text });
    });
});
