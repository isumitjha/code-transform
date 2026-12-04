import { describe, expect, it } from "vitest";
import {
    camelCase,
    constantCase,
    kebabCase,
    pascalCase,
    snakeCase,
    titleCase,
    words,
} from "./case";

describe("words", () => {
    it.each([
        ["userId", ["user", "Id"]],
        ["UserID", ["User", "ID"]],
        ["user_id", ["user", "id"]],
        ["USER_ID", ["USER", "ID"]],
        ["user-id", ["user", "id"]],
        ["user id", ["user", "id"]],
        ["user.id/name", ["user", "id", "name"]],
        ["  __user--id__  ", ["user", "id"]],
    ])("splits %j", (input, expected) => {
        expect(words(input)).toEqual(expected);
    });

    it("ends an acronym at the capital that starts the next word", () => {
        expect(words("XMLHttpRequest")).toEqual(["XML", "Http", "Request"]);
        expect(words("parseHTMLString")).toEqual(["parse", "HTML", "String"]);
        expect(words("IOError")).toEqual(["IO", "Error"]);
    });

    it("keeps a plural s with its acronym", () => {
        expect(words("userIDs")).toEqual(["user", "IDs"]);
        expect(words("URLsAndAPIs")).toEqual(["URLs", "And", "APIs"]);
        expect(words("parseHTMLStrings")).toEqual(["parse", "HTML", "Strings"]);
        expect(words("ISsue")).toEqual(["I", "Ssue"]);
    });

    it("keeps digits with the word they follow", () => {
        expect(words("utf8Decode")).toEqual(["utf8", "Decode"]);
        expect(words("base64_url")).toEqual(["base64", "url"]);
        expect(words("v2Api")).toEqual(["v2", "Api"]);
        expect(words("html5Parser")).toEqual(["html5", "Parser"]);
        expect(words("ABC123Def")).toEqual(["ABC123", "Def"]);
        expect(words("enable 2fa")).toEqual(["enable", "2fa"]);
        expect(words("x86_64")).toEqual(["x86", "64"]);
    });

    it("handles letters outside ASCII", () => {
        expect(words("naïveCafé")).toEqual(["naïve", "Café"]);
        expect(words("ÜberGröße")).toEqual(["Über", "Größe"]);
        expect(words("ΑλφαΒήτα")).toEqual(["Αλφα", "Βήτα"]);
        expect(words("日本語 テキスト")).toEqual(["日本語", "テキスト"]);
    });

    it("keeps combining marks with their letter", () => {
        const decomposed = "Cafe\u0301Bar";
        expect(words(decomposed)).toEqual(["Cafe\u0301", "Bar"]);
        expect(words("PDFE\u0301cole")).toEqual(["PDF", "E\u0301cole"]);
    });

    it("starts a word at a titlecase letter", () => {
        expect(words("x\u01c5ungla")).toEqual(["x", "\u01c5ungla"]);
    });

    it("treats emoji and punctuation as separators", () => {
        expect(words("ship 🚀 it!")).toEqual(["ship", "it"]);
        // U+FE0F after ⚠ and ❤ is a combining mark; it must not end up in the next word.
        expect(words("⚠️ low ❤️disk")).toEqual(["low", "disk"]);
    });

    it("finds no words in empty or separator-only text", () => {
        expect(words("")).toEqual([]);
        expect(words(" -_/ ")).toEqual([]);
    });
});

describe("case conversions", () => {
    const inputs = ["user id", "userId", "UserId", "user_id", "USER_ID", "user-id", "User Id"];

    it.each([
        [camelCase, "userId"],
        [pascalCase, "UserId"],
        [snakeCase, "user_id"],
        [constantCase, "USER_ID"],
        [kebabCase, "user-id"],
        [titleCase, "User Id"],
    ])("%o converts every style to %j", (convert, expected) => {
        for (const input of inputs) {
            expect(convert(input)).toBe(expected);
        }
    });

    it("turns acronyms into ordinary words", () => {
        expect(camelCase("XMLHttpRequest")).toBe("xmlHttpRequest");
        expect(pascalCase("XMLHttpRequest")).toBe("XmlHttpRequest");
        expect(snakeCase("XMLHttpRequest")).toBe("xml_http_request");
        expect(constantCase("parseHTMLString")).toBe("PARSE_HTML_STRING");
        expect(titleCase("parseHTMLString")).toBe("Parse Html String");
        expect(snakeCase("userIDs")).toBe("user_ids");
    });

    it("keeps digits in place", () => {
        expect(snakeCase("utf8Decode")).toBe("utf8_decode");
        expect(camelCase("version 2 beta")).toBe("version2Beta");
        expect(kebabCase("Base64URLEncoder")).toBe("base64-url-encoder");
        expect(pascalCase("2fa code")).toBe("2faCode");
    });

    it("converts non-ASCII letters with Unicode case mapping", () => {
        expect(snakeCase("naïveCafé")).toBe("naïve_café");
        expect(constantCase("übergröße")).toBe("ÜBERGRÖSSE");
        expect(camelCase("ΑΛΦΑ ΒΗΤΑ")).toBe("αλφαΒητα");
        expect(kebabCase("日本語 テキスト")).toBe("日本語-テキスト");
        // Deseret letters are outside the Basic Multilingual Plane (two UTF-16 code units each).
        expect(pascalCase("𐐨𐐯 𐐨")).toBe("𐐀𐐯𐐀");
    });

    it("converts each line separately and keeps every line break", () => {
        expect(camelCase("first name\r\nlast name\nemail address\r")).toBe(
            "firstName\r\nlastName\nemailAddress\r",
        );
        expect(constantCase("maxRetries\n\ntimeoutMs")).toBe("MAX_RETRIES\n\nTIMEOUT_MS");
    });

    it("keeps indentation and trailing whitespace", () => {
        expect(snakeCase("    userId  \n\tfirstName")).toBe("    user_id  \n\tfirst_name");
    });

    it("leaves lines without words alone", () => {
        expect(camelCase("---\nuser id\n  \n")).toBe("---\nuserId\n  \n");
    });

    it("drops punctuation between words, bullets included", () => {
        expect(camelCase("user.first-name (old)")).toBe("userFirstNameOld");
        expect(snakeCase("- first name")).toBe("first_name");
    });

    it("stays fast on long runs of spaces and combining marks", () => {
        const started = Date.now();
        expect(snakeCase(`a${" ".repeat(100_000)}b`)).toBe("a_b");
        expect(words(`a${"\u0301".repeat(100_000)}B`).join("")).toHaveLength(100_002);
        expect(Date.now() - started).toBeLessThan(1000);
    });

    it("returns empty text unchanged", () => {
        expect(camelCase("")).toBe("");
        expect(titleCase("")).toBe("");
    });
});
