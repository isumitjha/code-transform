import { describe, expect, it } from "vitest";
import manifest from "../package.json";
import { CHOOSE_COMMAND, menuItems, TRANSFORMS } from "./transforms";

const transformCommands = Object.keys(TRANSFORMS).map((name) => `codeTransform.${name}`);

describe("package.json", () => {
    it("declares exactly the commands that activate() registers, in the same order", () => {
        expect(manifest.contributes.commands.map((entry) => entry.command)).toEqual([
            CHOOSE_COMMAND,
            ...transformCommands,
        ]);
    });

    it("offers every transform in the quick pick, by its title", () => {
        const items = menuItems(manifest.contributes.commands);
        expect(items.map((item) => item.command)).toEqual(transformCommands);
        expect(items[0]).toEqual({ label: "camelCase", command: "codeTransform.camelCase" });
    });

    it("lists every command under one category with its own title", () => {
        const titles = manifest.contributes.commands.map((entry) => entry.title);
        expect(new Set(titles).size).toBe(titles.length);
        for (const entry of manifest.contributes.commands) {
            expect(entry.category).toBe("Code Transform");
        }
    });

    it("requires the VS Code version whose API types it is compiled against", () => {
        // Newer @types/vscode would let code use API that older supported versions lack.
        expect(manifest.engines.vscode).toBe(`^${manifest.devDependencies["@types/vscode"]}`);
    });
});
