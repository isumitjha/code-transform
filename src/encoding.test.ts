import { describe, expect, it } from "vitest";
import { decodeBase64, decodeUrl, encodeBase64, encodeUrl } from "./encoding";

describe("encodeBase64", () => {
    it.each([
        ["hello", "aGVsbG8="],
        ["héllo wörld", "aMOpbGxvIHfDtnJsZA=="],
        ["😀", "8J+YgA=="],
        ["a\r\nb", "YQ0KYg=="],
        ["", ""],
    ])("encodes the UTF-8 bytes of %j", (input, text) => {
        expect(encodeBase64(input)).toEqual({ ok: true, text });
    });

    it("rejects half of a surrogate pair instead of encoding U+FFFD", () => {
        expect(encodeBase64("ab\udc00")).toEqual({
            ok: false,
            message:
                "Cannot Base64-encode character 3 of the selection: it is half of a surrogate pair.",
        });
    });
});

describe("decodeBase64", () => {
    it.each([
        ["aGVsbG8=", "hello"],
        ["aGVsbG8", "hello"],
        ["aMOpbGxvIHfDtnJsZA==", "héllo wörld"],
        ["aMOp\nbGxv IHfD\r\ntnJsZA==", "héllo wörld"],
        ["c3ViamVjdHM/X2Q=", "subjects?_d"],
        ["c3ViamVjdHM_X2Q", "subjects?_d"],
        ["8J-YgA", "😀"],
        ["YQ0KYg==", "a\r\nb"],
        ["", ""],
    ])("decodes %j", (input, text) => {
        expect(decodeBase64(input)).toEqual({ ok: true, text });
    });

    it("keeps a byte order mark", () => {
        expect(decodeBase64("77u/aGk=")).toEqual({ ok: true, text: "\ufeffhi" });
    });

    it.each(["abc$", "a", "aGVsb", "aGk=aGk=", "a===", "aGk==", "aG=", "====", "=", "aGVsbG8=\0"])(
        "rejects %j",
        (input) => {
            expect(decodeBase64(input)).toEqual({
                ok: false,
                message: "Not valid Base64 or Base64URL.",
            });
        },
    );

    it("rejects bytes that are not UTF-8 text", () => {
        expect(decodeBase64("//4=")).toMatchObject({
            ok: false,
            message: expect.stringContaining("not UTF-8"),
        });
    });

    it("round-trips any well-formed text", () => {
        const text = "line 1\r\nline 2\t€ 𝄞 \u0000 end";
        const encoded = encodeBase64(text);
        expect(encoded.ok && decodeBase64(encoded.text)).toEqual({ ok: true, text });
    });

    it("stays fast on a long run of padding", () => {
        const started = Date.now();
        expect(decodeBase64(`${"=".repeat(100_000)}A`).ok).toBe(false);
        expect(Date.now() - started).toBeLessThan(1000);
    });
});

describe("encodeUrl", () => {
    it("percent-encodes like encodeURIComponent", () => {
        expect(encodeUrl("café au lait & more")).toEqual({
            ok: true,
            text: "caf%C3%A9%20au%20lait%20%26%20more",
        });
        expect(encodeUrl("a/b?c=d#e+f")).toEqual({ ok: true, text: "a%2Fb%3Fc%3Dd%23e%2Bf" });
        expect(encodeUrl("-_.!~*'()")).toEqual({ ok: true, text: "-_.!~*'()" });
        expect(encodeUrl("a\r\nb 😀")).toEqual({ ok: true, text: "a%0D%0Ab%20%F0%9F%98%80" });
        expect(encodeUrl("")).toEqual({ ok: true, text: "" });
    });

    it("rejects half of a surrogate pair instead of throwing", () => {
        expect(encodeUrl("ab\ud800c")).toEqual({
            ok: false,
            message:
                "Cannot URL-encode character 3 of the selection: it is half of a surrogate pair.",
        });
    });
});

describe("decodeUrl", () => {
    it.each([
        ["caf%C3%A9%20au%20lait%20%26%20more", "café au lait & more"],
        ["caf%c3%a9", "café"],
        ["%F0%9F%98%80 smile", "😀 smile"],
        ["a+b", "a+b"],
        ["already plain", "already plain"],
        ["", ""],
    ])("decodes %j", (input, text) => {
        expect(decodeUrl(input)).toEqual({ ok: true, text });
    });

    it.each([
        ["100%", 4],
        ["50% off", 3],
        ["%zz", 1],
        ["a%2", 2],
    ])("points at the broken %% sequence in %j", (input, position) => {
        expect(decodeUrl(input)).toEqual({
            ok: false,
            message: `Not valid URL encoding: the % at character ${position} of the selection is not followed by two hex digits.`,
        });
    });

    it("points at escapes that are not UTF-8", () => {
        expect(decodeUrl("ok%20then%C3%28 or %FF")).toEqual({
            ok: false,
            message:
                "Not valid URL encoding: the bytes at character 10 of the selection are not UTF-8 text.",
        });
    });

    it("round-trips any well-formed text", () => {
        const text = "a/b?c=d&e=f g\r\n€ 𝄞 %";
        const encoded = encodeUrl(text);
        expect(encoded.ok && decodeUrl(encoded.text)).toEqual({ ok: true, text });
    });
});
