import { describe, expect, it } from "vitest";
import manifest from "../package.json";
import { TRANSFORMS } from "./transforms";

describe("package.json", () => {
    it("declares exactly the commands that activate() registers, in the same order", () => {
        expect(manifest.contributes.commands.map((entry) => entry.command)).toEqual(
            Object.keys(TRANSFORMS).map((name) => `codeTransform.${name}`),
        );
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
