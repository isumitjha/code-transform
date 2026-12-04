import type { Result } from "./transforms";

/** Base64 of the text's UTF-8 bytes, with padding. */
export function encodeBase64(text: string): Result {
    return (
        notUtf8(text, "Base64-encode") ?? {
            ok: true,
            text: Buffer.from(text, "utf8").toString("base64"),
        }
    );
}

/**
 * Decodes standard Base64 or Base64URL, with or without padding and line breaks, to UTF-8 text.
 */
export function decodeBase64(text: string): Result {
    // Buffer skips characters it does not know, so check the input first. A last group of one
    // character, or padding that does not complete the last group of four, means data is missing.
    const match = /^([A-Za-z0-9+/_-]*)(={0,2})$/.exec(text.replace(/\s+/g, ""));
    const [, data = "", padding = ""] = match ?? [];
    if (!match || data.length % 4 === 1 || (padding && (data.length + padding.length) % 4 !== 0)) {
        return { ok: false, message: "Not valid Base64 or Base64URL." };
    }
    const bytes = Buffer.from(data, "base64");
    try {
        return {
            ok: true,
            text: new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes),
        };
    } catch {
        return {
            ok: false,
            message: "The decoded bytes are not UTF-8 text; it may be binary data.",
        };
    }
}

/** Percent-encodes everything except letters, digits and `-_.!~*'()`, like encodeURIComponent. */
export function encodeUrl(text: string): Result {
    return notUtf8(text, "URL-encode") ?? { ok: true, text: encodeURIComponent(text) };
}

// Half of a surrogate pair has no UTF-8 encoding: encodeURIComponent throws on it and Buffer
// silently writes U+FFFD instead.
function notUtf8(text: string, action: string): Result | undefined {
    const lone = text.search(/\p{Cs}/u);
    if (lone === -1) return undefined;
    return {
        ok: false,
        message: `Cannot ${action} character ${lone + 1} of the selection: it is half of a surrogate pair.`,
    };
}

/** Decodes `%XX` sequences as UTF-8. A `+` stays a `+`. */
export function decodeUrl(text: string): Result {
    const stray = text.search(/%(?![0-9a-fA-F]{2})/);
    if (stray !== -1) {
        return {
            ok: false,
            message: `Not valid URL encoding: the % at character ${stray + 1} of the selection is not followed by two hex digits.`,
        };
    }
    let invalid: number | undefined;
    // Each run of escapes holds whole UTF-8 characters, so runs can be decoded one at a time
    // and the first one that is not UTF-8 can be pointed at.
    const decoded = text.replace(/(?:%[0-9a-fA-F]{2})+/g, (run: string, index: number) => {
        try {
            return decodeURIComponent(run);
        } catch {
            invalid ??= index;
            return run;
        }
    });
    if (invalid !== undefined) {
        return {
            ok: false,
            message: `Not valid URL encoding: the bytes at character ${invalid + 1} of the selection are not UTF-8 text.`,
        };
    }
    return { ok: true, text: decoded };
}
