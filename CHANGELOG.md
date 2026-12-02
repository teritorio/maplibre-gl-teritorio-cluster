# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.2.0] - 2026-12-02

### Added

- New `getFeatureId` option in `TeritorioClusterOptions` to customize how feature IDs are extracted from GeoJSON features
- Exported `GetFeatureId` type for consumers implementing custom ID extraction
- Exported `getFeatureIdDefault` function as the default implementation
- Extended mock infrastructure with `removeLayer`, `getSource`, `getZoom`, `isSourceLoaded`, `querySourceFeatures`, `fitBounds`, `off` methods and `MockGeoJSONSource` class for testing
- Added `createMockMap` helper factory and feature helpers (`makeFeature`, `makeMapFeature`, `makeClusterFeature`) in `tests/mocks/helpers.ts`
- Comprehensive test coverage for `deepMerge`, `isClusterFeature`, `clusterRenderDefault`, `markerRenderDefault`, `pinMarkerRenderDefault`
- Tests for `onAdd`/`onRemove` lifecycle (listener registration, source validation, cleanup)
- Tests for `renderCustom` integration (cluster folding/unfolding, marker reuse, viewport changes, zoom boundaries)

### Fixed

- Re-render clusters during zoom animation via throttled zoom listener to avoid stale markers at intermediate zoom levels

### Changed

- **BREAKING**: The default `getFeatureId` implementation no longer parses `properties.metadata` as JSON
  - Previously: ID resolution followed `feature.id` > `properties.metadata.id` (with JSON parsing) > `properties.id`
  - Now: ID resolution follows `feature.id` > `properties.id`
  - Consumers relying on `properties.metadata.id` must provide a custom `getFeatureId` callback
