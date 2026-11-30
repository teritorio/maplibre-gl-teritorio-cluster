import type { GeoJSONFeature } from 'maplibre-gl'
import { describe, expect, it } from 'vitest'
import { getFeatureIdDefault, resolveFeatureId } from '../src/utils'

function makeFeature(overrides: Partial<GeoJSONFeature> & { properties?: Record<string, unknown> }): GeoJSONFeature {
  return {
    type: 'Feature',
    id: undefined,
    geometry: {
      type: 'Point',
      coordinates: [0, 0],
    },
    properties: {},
    ...overrides,
  } as unknown as GeoJSONFeature
}

describe('resolveFeatureId', () => {
  describe('cluster features', () => {
    it('returns id for a cluster feature', () => {
      const feature = makeFeature({
        id: 42,
        properties: { cluster: true },
      })
      expect(resolveFeatureId(feature, getFeatureIdDefault)).toBe('42')
    })

    it('throws when cluster feature has no id', () => {
      const feature = makeFeature({
        id: undefined,
        properties: { cluster: true },
      })
      expect(() => resolveFeatureId(feature, getFeatureIdDefault)).toThrow('Cluster feature is missing "id".')
    })

    it('ignores the getFeatureId callback for clusters', () => {
      const feature = makeFeature({
        id: 42,
        properties: { cluster: true },
      })
      const customGetId = () => 'custom-id'
      expect(resolveFeatureId(feature, customGetId)).toBe('42')
    })
  })

  describe('non-cluster features with custom callback', () => {
    it('uses the custom callback for non-cluster features', () => {
      const feature = makeFeature({
        id: 7,
        properties: { customField: 'my-id' },
      })
      const customGetId = (f: GeoJSONFeature) => (f.properties.customField as string)
      expect(resolveFeatureId(feature, customGetId)).toBe('my-id')
    })

    it('supports Vido-style metadata parsing via custom callback', () => {
      const feature = makeFeature({
        properties: {
          metadata: JSON.stringify({ id: 77 }),
        },
      })
      const vidoGetId = (f: GeoJSONFeature): string => {
        let metadata = f.properties.metadata
        if (typeof metadata === 'string') {
          try {
            metadata = JSON.parse(metadata)
          }
          catch {
            metadata = undefined
          }
        }
        const id = metadata?.id ?? f.properties?.id ?? f.id
        if (id == null)
          throw new Error('Feature is missing an id')
        return id.toString()
      }
      expect(resolveFeatureId(feature, vidoGetId)).toBe('77')
    })
  })
})

describe('getFeatureIdDefault', () => {
  describe('feature.id priority', () => {
    it('returns feature.id when set, ignoring properties.id', () => {
      const feature = makeFeature({
        id: 'abc',
        properties: { id: 'xyz' },
      })
      expect(getFeatureIdDefault(feature)).toBe('abc')
    })

    it('returns "0" when feature.id is 0 (falsy but valid)', () => {
      const feature = makeFeature({
        id: 0,
        properties: { id: 99 },
      })
      expect(getFeatureIdDefault(feature)).toBe('0')
    })

    it('returns distinct ids for features sharing the same properties.id but with unique feature.id', () => {
      const f1 = makeFeature({
        id: 1,
        properties: { id: 100 },
      })
      const f2 = makeFeature({
        id: 2,
        properties: { id: 100 },
      })
      expect(getFeatureIdDefault(f1)).toBe('1')
      expect(getFeatureIdDefault(f2)).toBe('2')
      expect(getFeatureIdDefault(f1)).not.toBe(getFeatureIdDefault(f2))
    })
  })

  describe('fallback to properties.id', () => {
    it('falls back to properties.id when feature.id is undefined', () => {
      const feature = makeFeature({
        properties: { id: 33 },
      })
      expect(getFeatureIdDefault(feature)).toBe('33')
    })

    it('falls back to properties.id when feature.id is null', () => {
      const feature = makeFeature({
        id: null,
        properties: { id: 44 },
      })
      expect(getFeatureIdDefault(feature)).toBe('44')
    })

    it('falls back to properties.id when feature.id is "" (empty string)', () => {
      const feature = makeFeature({
        id: '',
        properties: { id: 55 },
      })
      expect(getFeatureIdDefault(feature)).toBe('55')
    })
  })

  describe('error handling', () => {
    it('throws when both feature.id and properties.id are missing', () => {
      const feature = makeFeature({
        properties: {},
      })
      expect(() => getFeatureIdDefault(feature)).toThrow('Feature is missing an "id" in feature.id or properties.id.')
    })

    it('throws when properties.id is null and feature.id is undefined', () => {
      const feature = makeFeature({
        properties: { id: null },
      })
      expect(() => getFeatureIdDefault(feature)).toThrow('Feature is missing an "id" in feature.id or properties.id.')
    })
  })

  describe('no longer supports metadata parsing (breaking change)', () => {
    it('does not parse properties.metadata.id', () => {
      const feature = makeFeature({
        properties: {
          metadata: { id: 55 },
        },
      })
      // The default implementation no longer supports metadata parsing
      // Consumers must provide a custom getFeatureId callback for this
      expect(() => getFeatureIdDefault(feature)).toThrow('Feature is missing an "id" in feature.id or properties.id.')
    })

    it('does not parse metadata JSON string', () => {
      const feature = makeFeature({
        properties: {
          metadata: JSON.stringify({ id: 77 }),
        },
      })
      // The default implementation no longer supports metadata parsing
      expect(() => getFeatureIdDefault(feature)).toThrow('Feature is missing an "id" in feature.id or properties.id.')
    })
  })
})
