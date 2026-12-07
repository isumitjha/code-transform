# Changelog

Notable changes to this project. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.2.0]

### Added

- Base64 Encode, Base64 Decode, URL Encode and URL Decode. Decoding accepts Base64URL, missing padding and line breaks; input that does not decode to UTF-8 text shows a warning and changes nothing.
- Format JSON and Minify JSON for JSON selected in any file. Numbers, escapes and key order stay as written, and a syntax error is reported with its line and column.
- Choose Transform... lists every transform in one quick pick, so a single key binding reaches all of them.

## [0.1.0]

### Added

- Case commands: camelCase, PascalCase, snake_case, CONSTANT_CASE, kebab-case and Title Case. They share one word splitter that understands acronyms, digits and letters outside ASCII, and convert each line on its own.
- Sort Lines (Natural Order). Line breaks, CRLF included, stay where they were.
- Escape JSON String and Unescape JSON String. Invalid input shows a warning that names the character and changes nothing.
- Every command transforms all selections in one edit, which a single Undo reverts.
