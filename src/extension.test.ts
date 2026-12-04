import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ExtensionContext } from "vscode";
import { activate } from "./extension";
import { TRANSFORMS } from "./transforms";

type FakeSelection = { text: string; isEmpty: boolean };
type Builder = { replace: (selection: FakeSelection, text: string) => void };

// A stand-in for the parts of the VS Code API that src/extension.ts uses.
const host = vi.hoisted(() => ({
    commands: new Map<string, () => Promise<void>>(),
    editor: undefined as unknown,
    info: [] as string[],
    warnings: [] as string[],
}));

vi.mock("vscode", () => ({
    commands: {
        registerCommand: (id: string, callback: () => Promise<void>) => {
            host.commands.set(id, callback);
            return { dispose: () => undefined };
        },
    },
    window: {
        get activeTextEditor() {
            return host.editor;
        },
        showInformationMessage: (message: string) => host.info.push(message),
        showWarningMessage: (message: string) => host.warnings.push(message),
    },
}));

activate({ subscriptions: [] } as unknown as ExtensionContext);

/** Opens an editor with one selection per text; returns the edits applied to it. */
function openEditor(
    texts: string[],
    { applies = true, options = { insertSpaces: true, tabSize: 4, indentSize: 4 } } = {},
): [string, string][][] {
    const edits: [string, string][][] = [];
    host.editor = {
        options,
        selections: texts.map((text) => ({ text, isEmpty: text === "" })),
        document: { getText: (selection: FakeSelection) => selection.text },
        edit: async (build: (builder: Builder) => void) => {
            const replaced: [string, string][] = [];
            build({ replace: (selection, text) => replaced.push([selection.text, text]) });
            edits.push(replaced);
            return applies;
        },
    };
    return edits;
}

const run = (name: string) => host.commands.get(`codeTransform.${name}`)?.();

describe("activate", () => {
    beforeEach(() => {
        host.info = [];
        host.warnings = [];
    });

    it("registers a command for every transform", () => {
        expect([...host.commands.keys()]).toEqual(
            Object.keys(TRANSFORMS).map((name) => `codeTransform.${name}`),
        );
    });

    it("transforms every selection in a single edit", async () => {
        const edits = openEditor(["user id", "first_name"]);
        await run("camelCase");
        expect(edits).toEqual([
            [
                ["user id", "userId"],
                ["first_name", "firstName"],
            ],
        ]);
    });

    it("applies the text of a transform that can reject its input", async () => {
        const edits = openEditor(['say \\"hi\\"']);
        await run("unescapeJson");
        expect(edits).toEqual([[['say \\"hi\\"', 'say "hi"']]]);
    });

    it("skips empty selections and text that would not change", async () => {
        const edits = openEditor(["user id", "", "userId"]);
        await run("camelCase");
        expect(edits).toEqual([[["user id", "userId"]]]);
    });

    it("makes no edit when no selection changes", async () => {
        const edits = openEditor(["userId"]);
        await run("camelCase");
        expect(edits).toEqual([]);
    });

    it("changes nothing and warns when any selection is invalid", async () => {
        const edits = openEditor(["a\\nb", 'say "hi"']);
        await run("unescapeJson");
        expect(edits).toEqual([]);
        expect(host.warnings).toEqual([expect.stringContaining("Not a valid JSON string")]);
    });

    it("asks for a selection when nothing is selected or no editor is open", async () => {
        const edits = openEditor(["", ""]);
        await run("sortLines");
        host.editor = undefined;
        await run("sortLines");
        expect(edits).toEqual([]);
        expect(host.info).toEqual([
            "Select the text to transform first.",
            "Select the text to transform first.",
        ]);
    });

    it("lays out JSON with the editor's indentation", async () => {
        const json = '{"a":[1]}';
        let edits = openEditor([json], {
            options: { insertSpaces: true, tabSize: 4, indentSize: 2 },
        });
        await run("formatJson");
        expect(edits).toEqual([[[json, '{\n  "a": [\n    1\n  ]\n}']]]);
        edits = openEditor([json], { options: { insertSpaces: false, tabSize: 4, indentSize: 4 } });
        await run("formatJson");
        expect(edits).toEqual([[[json, '{\n\t"a": [\n\t\t1\n\t]\n}']]]);
    });

    it("warns when the editor does not apply the edit", async () => {
        openEditor(["b\na"], { applies: false });
        await run("sortLines");
        expect(host.warnings).toEqual([expect.stringContaining("The text was not changed")]);
    });
});
