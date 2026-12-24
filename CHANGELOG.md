# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-17

### Added

- First version of the Helen / Oomi integration, created from the Gladys JavaScript template.
- Finnish spot electricity price device: price now, average, lowest and highest price of the day (c/kWh, contract margin included) and a "cheap price now" flag, read from the public market data (cloud, Finland only).
- Configuration: contract margin, cheap and expensive thresholds, refresh interval, and a "Test the price service" button.
- Scene trigger "Price level changed", scene actions "Refresh the spot prices" and "Find the cheapest period", and the "Spot prices" dashboard widget.
- Cover image and documentation in English, French, German and Spanish.

### Changed

- The SDK `@gladysassistant/integration-sdk` is at its latest version (0.16.1); no upgrade was needed.

### Removed

- The template's demonstration devices (weather station, plug, light, switch, camera, motion sensor), the `identify` action and the `demo_status` widget.

[Unreleased]: https://github.com/gboulvin/gladys-helen-oomi/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-helen-oomi/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-helen-oomi/releases/tag/v1.1.0
