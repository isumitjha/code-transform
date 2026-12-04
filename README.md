# code-transform

[![CI](https://github.com/isumitjha/code-transform/actions/workflows/ci.yml/badge.svg)](https://github.com/isumitjha/code-transform/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A VS Code extension for the small text chores that otherwise send you to a website or a one-off script: turning a list of words into identifiers, converting between naming styles, sorting lines in natural order, escaping text for a JSON string and decoding a Base64 value. Every command works on all selections at once, is undone in one step, and runs offline on the selected text only.

VS Code has its own **Transform to … Case** commands, but each one recognises only some styles: Transform to Snake Case turns `userId` into `user_id` but leaves `user-id` and `user id` as they are, and Transform to Camel Case turns `USER_ID` into `USERID`. There is no CONSTANT_CASE, and **Sort Lines Ascending** puts `file10` before `file2`. The case commands here share one word splitter, so any style converts to any other.

## Commands

Open the Command Palette (<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd>, or <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd> on macOS) and type `Code Transform`, or run **Code Transform: Choose Transform...** to pick from a list of only the transforms. No command has a keyboard shortcut by default. To reach every transform with one key, open **Preferences: Open Keyboard Shortcuts**, search for `codeTransform.choose` and press the keys you want.

### Case

| Command | Before | After |
| ------- | ------ | ----- |
| Code Transform: camelCase | `user_id`, `XMLHttpRequest` | `userId`, `xmlHttpRequest` |
| Code Transform: PascalCase | `user-id`, `parse html string` | `UserId`, `ParseHtmlString` |
| Code Transform: snake_case | `XMLHttpRequest`, `utf8Decode` | `xml_http_request`, `utf8_decode` |
| Code Transform: CONSTANT_CASE | `maxRetryCount`, `max-retry-count` | `MAX_RETRY_COUNT` |
| Code Transform: kebab-case | `fontSize`, `Font Size` | `font-size` |
| Code Transform: Title Case | `createdAt`, `user_id` | `Created At`, `User Id` |

Words end at spaces, punctuation, `_` and `-`, and where the case changes. An acronym ends at the capital that starts the next word (`XMLHttpRequest` is XML, Http, Request) and keeps a plural `s` (`userIDs` is user, IDs), digits stay with the word they follow (`utf8`, `base64`), and letters outside ASCII use Unicode case rules. Each line is converted on its own and keeps its indentation, so a list of names stays a list. Punctuation is dropped like any other separator, so leave bullets and quotes out of the selection:

```text
first name           firstName
last name       →    lastName
email address        emailAddress
```

Title Case is for turning identifiers into labels. For prose, VS Code's own Transform to Title Case keeps punctuation such as apostrophes.

### Lines

| Command | Before | After |
| ------- | ------ | ----- |
| Code Transform: Sort Lines (Natural Order) | `file10.txt` `File2.txt` `file1.txt` `file2.txt` | `file1.txt` `file2.txt` `File2.txt` `file10.txt` |

Each value in the table is one line. Sorting compares numbers by value, puts upper and lower case together, and gives the same order on every machine whatever its language settings. Like every command here it works on exactly the selected text, so select whole lines. Line breaks stay where they were, CRLF included, and a selection that ends with a line break still does.

### JSON strings

**Escape JSON String** turns the selection into text that can go between the quotes of a JSON string:

```text
He said "hi"
C:\temp
```

becomes `He said \"hi\"\nC:\\temp`. **Unescape JSON String** turns it back, with or without the quotes selected.

Input that is not a valid JSON string, such as an unescaped quote or an unknown escape like `\x`, shows a warning that names the character and changes nothing.

### JSON formatting

**Format JSON** lays out the selected JSON with the editor's indentation, and **Minify JSON** puts it on one line. Both work in any file, such as a request body in a test, a log or a Markdown document.

```json
{"id":12345678901234567890,"tags":["a","b"],"empty":{}}
```

becomes

```json
{
    "id": 12345678901234567890,
    "tags": [
        "a",
        "b"
    ],
    "empty": {}
}
```

They work on the text instead of parsing it into values, so large numbers such as 64-bit IDs, string escapes and key order stay exactly as written. Whitespace around the selected JSON is kept. Invalid JSON changes nothing and shows where the problem is: `[1, 2,]` gives `Not valid JSON at line 1, column 7 of the selection: expected a value.`

### Base64 and URLs

| Command | Before | After |
| ------- | ------ | ----- |
| Code Transform: Base64 Encode | `héllo wörld` | `aMOpbGxvIHfDtnJsZA==` |
| Code Transform: Base64 Decode | `aMOpbGxvIHfDtnJsZA` | `héllo wörld` |
| Code Transform: URL Encode | `café au lait & more` | `caf%C3%A9%20au%20lait%20%26%20more` |
| Code Transform: URL Decode | `caf%C3%A9%20au%20lait%20%26%20more` | `café au lait & more` |

Base64 works on the UTF-8 bytes of the text. Decoding accepts the standard and URL-safe (Base64URL) alphabets, with or without padding and line breaks, and warns instead of changing anything when the input is not Base64 or does not decode to UTF-8 text, such as an image. URL Encode escapes everything except letters, digits and `-_.!~*'()`, like `encodeURIComponent`, so the result is safe as a query value or path segment. URL Decode leaves `+` as it is, and points at a `%` that is not followed by two hex digits.

## Multiple cursors

Every command transforms each selection separately, in one edit, so a single Undo reverts the whole command. If any selection cannot be transformed, nothing changes and a warning says why. Empty selections are left alone.

## Install

Code Transform is not published on the Visual Studio Marketplace or Open VSX yet. Build the `.vsix` package and install it:

```sh
git clone https://github.com/isumitjha/code-transform
cd code-transform
npm ci
npm run package     # writes dist/code-transform-<version>.vsix
code --install-extension dist/code-transform-*.vsix
```

You can also use **Extensions: Install from VSIX...** in the Command Palette. It needs VS Code 1.101 or newer, or an editor built on VS Code 1.101 or newer, such as VSCodium or Cursor (their command line tools are `codium` and `cursor`).

## Privacy

- **No telemetry and no network access.** The extension has no settings and opens no files. When you run one of its commands it reads the text of the current selections, and nothing else.
- **Works offline and in Restricted Mode**, since it never runs or reads anything from the workspace.
- **Small enough to read.** There are no runtime dependencies; the package contains the compiled, unminified code in `dist/`, the manifest, this README, the changelog and the license. `unzip -l dist/code-transform-*.vsix` lists them.

## Development

Requires Node.js 24 or newer.

| Command | What it does |
| ------- | ------------ |
| `npm run dev` | Compile `src/` to `dist/` again whenever a file changes |
| `npm run lint` | Biome lint and format check |
| `npm run format` | Apply Biome formatting and safe fixes |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest unit tests |
| `npm run build` | Compile `src/` to `dist/` |
| `npm run check` | Lint, typecheck, test and build, as CI does |
| `npm run package` | Build `dist/code-transform-<version>.vsix` |

Each transform is a pure function in `src/case.ts`, `src/lines.ts`, `src/json.ts` or `src/encoding.ts`, with its tests next to it. `src/extension.ts` only registers the commands and applies the results to the editor. `src/extension.test.ts` tests it against a stub of the `vscode` module, and `src/manifest.test.ts` checks that `package.json` declares exactly the commands that are registered. There are no integration tests that start VS Code itself (with `@vscode/test-electron`), so how VS Code applies the edit is not tested automatically.

The build is plain `tsc`: with no runtime dependencies there is nothing to bundle, so a bundler would only add a dependency. To try a change, keep `npm run dev` running and start VS Code with the extension loaded; after each change, run **Developer: Reload Window** in that window:

```sh
code --extensionDevelopmentPath="$PWD"
```

See [CONTRIBUTING.md](CONTRIBUTING.md) and [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE)
