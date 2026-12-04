import { describe, expect, it } from "vitest";
import { escapeJson, formatJson, minifyJson, unescapeJson } from "./json";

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

const format = (input: string, indent = "  ") => {
    const result = formatJson(input, indent);
    if (!result.ok) throw new Error(`unexpected error: ${result.message}`);
    return result.text;
};

const formatError = (input: string) => {
    const result = formatJson(input, "  ");
    if (result.ok) throw new Error(`expected an error for ${JSON.stringify(input)}`);
    return result.message;
};

const sample =
    '{"name":"code-transform","tags":["json", "case"],"nested":{"empty":{},"list":[],"n":null},"ok":true,"s":"a\\"b\\n"}';

describe("formatJson", () => {
    it("indents like JSON.stringify", () => {
        expect(format(sample)).toBe(JSON.stringify(JSON.parse(sample), null, 2));
        expect(format(sample, "    ")).toBe(JSON.stringify(JSON.parse(sample), null, 4));
        expect(format(sample, "\t")).toBe(JSON.stringify(JSON.parse(sample), null, "\t"));
    });

    it("re-indents JSON that is already laid out, keeping CRLF line breaks", () => {
        const crlf = (json: string) => json.replace(/\n/g, "\r\n");
        const pretty = crlf(JSON.stringify(JSON.parse(sample), null, 4));
        expect(format(pretty)).toBe(crlf(JSON.stringify(JSON.parse(sample), null, 2)));
        expect(format(pretty, "    ")).toBe(pretty);
    });

    it("keeps numbers exactly as written", () => {
        expect(format('{"id": 12345678901234567890, "price": 1.10, "big": 1E400}', "")).toBe(
            '{"id":12345678901234567890,"price":1.10,"big":1E400}',
        );
    });

    it("keeps string escapes, key order and repeated keys as written", () => {
        expect(format('{"b": "caf\\u00e9", "a": 1, "1": 2, "a": 3}', "")).toBe(
            '{"b":"caf\\u00e9","a":1,"1":2,"a":3}',
        );
    });

    it("keeps the whitespace around the JSON", () => {
        expect(format('  {"a": [1]}\n')).toBe('  {\n  "a": [\n    1\n  ]\n}\n');
    });

    it("writes empty objects and arrays on one line", () => {
        expect(format("{ } ")).toBe("{} ");
        expect(format('[ [ ], { "a" : { } } ]')).toBe('[\n  [],\n  {\n    "a": {}\n  }\n]');
    });

    it.each([
        "0",
        "-0.5e+10",
        '"plain"',
        "true",
        "false",
        "null",
        '"\\ud800 lone surrogate"',
        '"\\u0041\\/\\\\\\b\\f\\n\\r\\t"',
        '["é","😀","\\u00e9"]',
    ])("accepts %j", (input) => {
        expect(format(input, "")).toBe(input);
    });

    it.each(["", " ", "\r\n\t"])("leaves %j unchanged", (input) => {
        expect(formatJson(input, "  ")).toEqual({ ok: true, text: input });
    });

    it("stays fast on long runs of whitespace", () => {
        const started = Date.now();
        expect(format(`[${" ".repeat(100_000)}1 ]`, "")).toBe("[1]");
        expect(Date.now() - started).toBeLessThan(1000);
    });

    it("handles deep nesting and long strings without overflowing the stack", () => {
        const deep = `${"[".repeat(100_000)}${"]".repeat(100_000)}`;
        expect(format(deep, "")).toBe(deep);
        const escapes = JSON.stringify(['say "hi"\n'.repeat(500_000)]);
        expect(format(escapes, "")).toBe(escapes);
    });

    it.each([
        ["[1, 2,]", "line 1, column 7 of the selection: expected a value"],
        ["  [1, 2,]", "line 1, column 9 of the selection: expected a value"],
        ['{"a": 1,\n  "b": }', "line 2, column 8 of the selection: expected a value"],
        ['{\r\n"a": x}', "line 2, column 6 of the selection: expected a value"],
        ['{"a" 1}', 'line 1, column 6 of the selection: expected ":"'],
        ["{a: 1}", "line 1, column 2 of the selection: expected a property name in double quotes"],
        ['{"a": 1,}', "line 1, column 9 of the selection: expected a property name"],
        ["[1 2]", 'line 1, column 4 of the selection: expected "," or "]"'],
        ['{"a": 1]', 'line 1, column 8 of the selection: expected "," or "}"'],
        ["[1] [2]", "line 1, column 5 of the selection: unexpected text after the end of the JSON"],
        ["01", "line 1, column 2 of the selection: unexpected text after the end"],
        ["[", "line 1, column 2 of the selection: expected a value"],
        ["{", "line 1, column 2 of the selection: expected a property name"],
        ['["abc', "line 1, column 2 of the selection: string is not closed"],
        ['"a\\x"', "line 1, column 3 of the selection: invalid escape sequence"],
        ['"a\\u12g4"', "line 1, column 3 of the selection: invalid escape sequence"],
        ['"a\tb"', "line 1, column 3 of the selection: line break or control character"],
        ["NaN", "line 1, column 1 of the selection: expected a value"],
        ["'single'", "line 1, column 1 of the selection: expected a value"],
        ["[1.]", 'line 1, column 3 of the selection: expected "," or "]"'],
        ["[-]", "line 1, column 2 of the selection: expected a value"],
        ["[nul]", "line 1, column 2 of the selection: expected a value"],
    ])("reports the position of the error in %j", (input, message) => {
        expect(formatError(input)).toContain(`Not valid JSON at ${message}`);
    });
});

describe("minifyJson", () => {
    it("puts the JSON on one line without spaces", () => {
        const pretty = JSON.stringify(JSON.parse(sample), null, 4);
        expect(minifyJson(pretty)).toEqual({ ok: true, text: JSON.stringify(JSON.parse(sample)) });
    });

    it("keeps the whitespace around the JSON", () => {
        expect(minifyJson('\n  { "a" : [ 1 , 2 ] }  \n')).toEqual({
            ok: true,
            text: '\n  {"a":[1,2]}  \n',
        });
    });
});
