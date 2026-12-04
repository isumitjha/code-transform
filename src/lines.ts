// A fixed locale, so the same lines sort the same way on every machine. `numeric` compares runs
// of digits by value; case and accents only decide between lines that are otherwise equal.
const collator = new Intl.Collator("en", { numeric: true });
const LINE_BREAK = /(\r\n|\r|\n)/;

/**
 * Rearranges the lines of `text`. Line breaks stay in their positions, so CRLF and mixed endings
 * survive, and a final line break stays at the end instead of becoming an empty line.
 */
function mapLines(text: string, change: (lines: string[]) => string[]): string {
    const parts = text.split(LINE_BREAK);
    const lines = parts.filter((_, i) => i % 2 === 0);
    const breaks = parts.filter((_, i) => i % 2 === 1);
    let end = "";
    if (lines.length > 1 && lines.at(-1) === "") {
        lines.pop();
        end = breaks.pop() ?? "";
    }
    const changed = change(lines);
    const result = changed
        .map((line, i) => line + (i < changed.length - 1 ? (breaks[i] ?? "") : end))
        .join("");
    // A lone CR that lands just before an LF would read as one CRLF and swallow the empty line
    // between them. Only text that mixes lone CRs with LFs can get there; it falls back to the
    // first kind of line break throughout.
    if (result.split(/\r\n|\r|\n/).length === changed.length + (end ? 1 : 0)) return result;
    const first = parts[1] ?? "";
    return changed.join(first) + (end ? first : "");
}

/** Natural order: `file2` before `file10`. Lines that compare equal keep their order. */
export function sortLines(text: string): string {
    return mapLines(text, (lines) => lines.toSorted(collator.compare));
}
