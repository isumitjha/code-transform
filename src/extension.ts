import {
    commands,
    type ExtensionContext,
    type Selection,
    type TextEditorOptions,
    window,
} from "vscode";
import { CHOOSE_COMMAND, menuItems, TRANSFORMS, type Transform } from "./transforms";

export function activate(context: ExtensionContext): void {
    for (const [name, transform] of Object.entries(TRANSFORMS)) {
        context.subscriptions.push(
            commands.registerCommand(`codeTransform.${name}`, () => run(transform)),
        );
    }
    context.subscriptions.push(
        commands.registerCommand(CHOOSE_COMMAND, async () => {
            const items = menuItems(context.extension.packageJSON.contributes.commands);
            const choice = await window.showQuickPick(items, {
                placeHolder: "Choose a transform for the selected text",
            });
            if (choice) await commands.executeCommand(choice.command);
        }),
    );
}

/**
 * Transforms every selection of the active editor in a single edit, so one undo reverts all of
 * them. Empty selections are skipped. If any selection is invalid input, nothing changes and a
 * warning says why.
 */
async function run(transform: Transform): Promise<void> {
    const editor = window.activeTextEditor;
    if (!editor || editor.selections.every((selection) => selection.isEmpty)) {
        void window.showInformationMessage("Select the text to transform first.");
        return;
    }
    const indent = indentation(editor.options);
    const edits: [Selection, string][] = [];
    for (const selection of editor.selections) {
        if (selection.isEmpty) continue;
        const before = editor.document.getText(selection);
        const result = transform(before, indent);
        if (typeof result !== "string" && !result.ok) {
            void window.showWarningMessage(result.message);
            return;
        }
        const after = typeof result === "string" ? result : result.text;
        if (after !== before) edits.push([selection, after]);
    }
    if (edits.length === 0) return;
    const applied = await editor.edit((builder) => {
        for (const [selection, text] of edits) builder.replace(selection, text);
    });
    if (!applied) {
        void window.showWarningMessage(
            "The text was not changed: the document is read-only or changed meanwhile.",
        );
    }
}

/** One level of indentation as the editor would insert it. */
function indentation(options: TextEditorOptions): string {
    if (options.insertSpaces === false) return "\t";
    const size = typeof options.indentSize === "number" ? options.indentSize : options.tabSize;
    return " ".repeat(typeof size === "number" ? size : 4);
}
