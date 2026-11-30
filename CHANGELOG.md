# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- New `getFeatureId` option in `TeritorioClusterOptions` to customize how feature IDs are extracted from GeoJSON features
- Exported `GetFeatureId` type for consumers implementing custom ID extraction
- Exported `getFeatureIdDefault` function as the default implementation

### Changed

- **BREAKING**: The default `getFeatureId` implementation no longer parses `properties.metadata` as JSON
  - Previously: ID resolution followed `feature.id` > `properties.metadata.id` (with JSON parsing) > `properties.id`
  - Now: ID resolution follows `feature.id` > `properties.id`
  - Consumers relying on `properties.metadata.id` (e.g., Vido) must provide a custom `getFeatureId` callback

### Migration Guide

If your features use `properties.metadata.id` (common in Vido), provide a custom `getFeatureId` option:

```ts
const cluster = new TeritorioCluster('layer', 'source', {
  getFeatureId: (feature) => {
    let metadata = feature.properties.metadata
    if (typeof metadata === 'string') {
      try {
        metadata = JSON.parse(metadata)
      }
      catch {
        metadata = undefined
      }
    }
    return (metadata?.id ?? feature.properties?.id ?? feature.id).toString()
  }
})
```
