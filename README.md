# LocaleDelta

[![Tests](https://github.com/gabrieladia1979/LocaleDelta/actions/workflows/tests.yml/badge.svg)](https://github.com/gabrieladia1979/LocaleDelta/actions/workflows/tests.yml)

Find **new** JSON translation mistakes in a pull request, even if hundreds of keys were already missing. No runtime dependencies. Runs offline.

[Open the interactive demo](https://gabrieladia1979.github.io/LocaleDelta/) · [Reproduce sample findings](https://github.com/gabrieladia1979/LocaleDelta/blob/main/CASES.md) · [Contribute](https://github.com/gabrieladia1979/LocaleDelta/blob/main/CONTRIBUTING.md)

## Install from GitHub

Download [locale-delta-0.2.0.tgz](https://github.com/gabrieladia1979/LocaleDelta/releases/download/v0.2.0/locale-delta-0.2.0.tgz) into your project directory. Check the SHA-256 against the [release](https://github.com/gabrieladia1979/LocaleDelta/releases/tag/v0.2.0). Install the local archive so npm versions that restrict remote URLs can use it. Keep the archive available for subsequent installs, or use the GitHub Action below.

    npm install --save-dev ./locale-delta-0.2.0.tgz
    npx locale-delta locales/en.json locales/es.json

## GitHub Actions

Add this workflow under .github/workflows and adjust both paths. The default checks the full translation. To hide earlier findings, also supply old-source and old-target pointing to files from your baseline. Use syntax: single for {name} variables.

```yaml
name: Translations
on: [pull_request]
permissions:
  contents: read
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 24
      - uses: gabrieladia1979/LocaleDelta@v0.2.0
        with:
          source: locales/en.json
          target: locales/es.json
```


## Quick start

Use Node.js 20 or later. Clone the project or download and extract the source archive.

    git clone https://github.com/gabrieladia1979/LocaleDelta.git
    cd LocaleDelta
    node cli.js examples/en.json examples/es.json --base examples/en.json examples/previous.json

Without --base, the example reports two problems. The baseline comparison ignores the already missing save key and reports the variable renamed by the translator.

    variables "/account/hello" expected ["name"] got ["nombre"]
    1 reported, 1 pre-existing ignored

Run node cli.js examples/en.json examples/fixed.json to see a clean result. Exit codes are 0 for clean, 1 for findings and 2 for input errors. Use --json for machine-readable results. To check a pull request, supply the current source and translation followed by --base and both files from the parent revision. Pass the same source twice only if unchanged.

## Usage

    node cli.js SOURCE TARGET [--base OLD_SOURCE OLD_TARGET] [--single] [--json]

Default syntax is {{name}}. A formatted i18next variable, `{{name, format}}` or `{{name, format, ::skeleton}}`, counts by its name only: `{{amount, currency}}` names `amount`, so dropping the whole token reports a missing name and swapping `currency` for `number` reports nothing. Whitespace around the name and before the comma is free. Use --single for {name} or {0}; single-brace mode is unchanged and does not read formatters. Both sides must use the same syntax. For a browser-only demo, open docs/index.html directly. Run node --test for the suite and node scripts/build.js after editing the demo or comparison logic.

## Scope

Accepts nested JSON objects with string leaves. Paths use JSON Pointer. Checks missing and extra keys, object/string mismatches, blank translations and simple variables including repetitions. In double-brace mode a variable is `{{name}}` or `{{name, format[, ...]}}`: the name must start with a letter or `_`, can hold letters, digits, `_`, `.` and `-`, and the formatter text after the first comma is ignored. A missing subtree gets one finding. Baselines match by path, code and, for variable issues, expected and actual names. Changes within an already missing subtree remain suppressed.

No arrays, ICU plural rules, formatters, duplicate-key detection or linguistic review. Language-specific keys may generate false positives. Run a full comparison before adopting a baseline.

## En español

Desde esta carpeta, ejecutá los comandos de arriba. Los dos ejemplos con errores devuelven código 1 a propósito. Para probarlo en tu proyecto, reemplazá los archivos de ejemplo por el original y su traducción. No se envían datos a ningún servidor.

See [contributing](https://github.com/gabrieladia1979/LocaleDelta/blob/main/CONTRIBUTING.md). MIT license.



