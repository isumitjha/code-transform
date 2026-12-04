import { describe, expect, it } from "vitest";
import { sortLines } from "./lines";

/** Every string up to `length` characters long made of `alphabet`. */
function* strings(alphabet: string[], length: number): Generator<string> {
    yield "";
    if (length === 0) return;
    for (const shorter of strings(alphabet, length - 1)) {
        for (const char of alphabet) yield shorter + char;
    }
}

describe("sortLines", () => {
    it("never loses, merges or invents a line, whatever the mix of line breaks", () => {
        for (const text of strings(["a", "b", "\r", "\n"], 7)) {
            const lines = text.split(/\r\n|\r|\n/);
            const trailing = lines.length > 1 && lines.at(-1) === "";
            if (trailing) lines.pop();
            const result = sortLines(text).split(/\r\n|\r|\n/);
            expect(result, JSON.stringify(text)).toEqual([
                ...lines.toSorted((a, b) => a.localeCompare(b, "en", { numeric: true })),
                ...(trailing ? [""] : []),
            ]);
        }
    });

    it("compares numbers by value", () => {
        expect(sortLines("file10\nfile2\nfile1")).toBe("file1\nfile2\nfile10");
        expect(sortLines("v1.10.0\nv1.9.2\nv1.9.10")).toBe("v1.9.2\nv1.9.10\nv1.10.0");
    });

    it("sorts upper and lower case together, lower case first on a tie", () => {
        expect(sortLines("banana\nApple\napple\nCherry")).toBe("apple\nApple\nbanana\nCherry");
    });

    it("sorts accented letters next to their base letter", () => {
        expect(sortLines("f\né\ne")).toBe("e\né\nf");
    });

    it("keeps the order of lines that compare equal", () => {
        expect(sortLines("b\n01\na\n1")).toBe("01\n1\na\nb");
    });

    it("keeps a trailing line break at the end", () => {
        expect(sortLines("b\na\n")).toBe("a\nb\n");
        expect(sortLines("b\r\na\r\n")).toBe("a\r\nb\r\n");
    });

    it("keeps line breaks in their positions", () => {
        expect(sortLines("c\r\nb\na\rd")).toBe("a\r\nb\nc\rd");
    });

    it("sorts empty lines first", () => {
        expect(sortLines("b\n\na")).toBe("\na\nb");
    });

    it("falls back to one kind of line break where a lone CR would merge with an LF", () => {
        expect(sortLines("\rx\n\ny")).toBe("\r\rx\ry");
    });

    it.each(["", "one line", "\n", "\r\n"])("leaves %j unchanged", (input) => {
        expect(sortLines(input)).toBe(input);
    });
});
