// Anything that is not a letter, combining mark or digit separates words, together with the marks
// that follow it (the variation selector in `⚠️`).
const SEPARATORS = /(?:[^\p{L}\p{M}\p{N}]\p{M}*)+/u;
// Inside a run of letters and digits, a new word starts at a capital that follows a lower-case
// letter or a digit (`userId`, `v2Api`), and at the last capital of an acronym when a lower-case
// letter follows it (`XMLHttp`), unless that letter is a plural `s` that ends the word (`URLs`).
// Digits stay with the word they follow (`utf8`, `base64`). Combining marks after a letter count
// as part of it; the limit of 8 keeps the lookbehinds from rescanning long runs of marks at every
// position.
const BOUNDARIES =
    /(?<=[\p{Ll}\p{N}]\p{M}{0,8})(?=[\p{Lu}\p{Lt}])|(?<=[\p{Lu}\p{Lt}]\p{M}{0,8})(?=[\p{Lu}\p{Lt}]\p{M}{0,8}\p{Ll})(?!\p{Lu}s(?!\p{Ll}))/u;

/** Splits identifiers and phrases into words: `XMLHttpRequest_v2` gives XML, Http, Request, v2. */
export function words(text: string): string[] {
    return text
        .split(SEPARATORS)
        .flatMap((part) => part.split(BOUNDARIES))
        .filter((word) => word !== "");
}

function capitalize(word: string): string {
    // By code point, so letters outside the Basic Multilingual Plane are capitalized too.
    const [first = "", ...rest] = word;
    return first.toUpperCase() + rest.join("").toLowerCase();
}

/**
 * Converts each line on its own, so a list of names stays a list. A line's indentation, trailing
 * whitespace and line break are kept; a line without any words is left alone.
 */
function convert(text: string, join: (words: string[]) => string): string {
    return text.replace(/[^\r\n]+/g, (line) => {
        const found = words(line);
        if (found.length === 0) return line;
        const indentation = line.length - line.trimStart().length;
        return line.slice(0, indentation) + join(found) + line.slice(line.trimEnd().length);
    });
}

/** `user_id` → `userId` */
export function camelCase(text: string): string {
    return convert(text, (words) =>
        words.map((word, i) => (i === 0 ? word.toLowerCase() : capitalize(word))).join(""),
    );
}

/** `user_id` → `UserId` */
export function pascalCase(text: string): string {
    return convert(text, (words) => words.map(capitalize).join(""));
}

/** `userId` → `user_id` */
export function snakeCase(text: string): string {
    return convert(text, (words) => words.join("_").toLowerCase());
}

/** `userId` → `USER_ID` */
export function constantCase(text: string): string {
    return convert(text, (words) => words.join("_").toUpperCase());
}

/** `userId` → `user-id` */
export function kebabCase(text: string): string {
    return convert(text, (words) => words.join("-").toLowerCase());
}

/** `userId` → `User Id` */
export function titleCase(text: string): string {
    return convert(text, (words) => words.map(capitalize).join(" "));
}
