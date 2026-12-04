# Changelog

Notable changes to this project. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.0]

### Added

- Case commands: camelCase, PascalCase, snake_case, CONSTANT_CASE, kebab-case and Title Case. They share one word splitter that understands acronyms, digits and letters outside ASCII, and convert each line on its own.
- Sort Lines (Natural Order). Line breaks, CRLF included, stay where they were.
- Escape JSON String and Unescape JSON String. Invalid input shows a warning that names the character and changes nothing.
- Every command transforms all selections in one edit, which a single Undo reverts.
