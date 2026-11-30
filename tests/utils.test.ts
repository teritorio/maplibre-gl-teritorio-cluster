import type { GeoJSONFeature } from 'maplibre-gl'
import * as maplibre from 'maplibre-gl'
import { describe, expect, it } from 'vitest'
import { deepMerge } from '../src/utils/deep-merge'
import {
  clusterRenderDefault,
  markerRenderDefault,
  pinMarkerRenderDefault,
} from '../src/utils/helpers'
import {
  getFeatureIdDefault,
  isClusterFeature,
  resolveFeatureId,
} from '../src/utils/index'
import { makeFeature } from './mocks/helpers'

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

    it('returns "0" when properties.id is 0 (falsy but valid)', () => {
      const feature = makeFeature({
        properties: { id: 0 },
      })
      expect(getFeatureIdDefault(feature)).toBe('0')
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

describe('isClusterFeature', () => {
  it('returns true when properties.cluster is true', () => {
    const feature = makeFeature({
      properties: { cluster: true },
    })
    expect(isClusterFeature(feature)).toBe(true)
  })

  it('returns true when properties.cluster is truthy (1)', () => {
    const feature = makeFeature({
      properties: { cluster: 1 },
    })
    expect(isClusterFeature(feature)).toBe(true)
  })

  it('returns true when properties.cluster is truthy (non-empty string)', () => {
    const feature = makeFeature({
      properties: { cluster: 'yes' },
    })
    expect(isClusterFeature(feature)).toBe(true)
  })

  it('returns false when properties.cluster is false', () => {
    const feature = makeFeature({
      properties: { cluster: false },
    })
    expect(isClusterFeature(feature)).toBe(false)
  })

  it('returns false when properties.cluster is 0', () => {
    const feature = makeFeature({
      properties: { cluster: 0 },
    })
    expect(isClusterFeature(feature)).toBe(false)
  })

  it('returns false when properties.cluster is undefined', () => {
    const feature = makeFeature({
      properties: {},
    })
    expect(isClusterFeature(feature)).toBe(false)
  })

  it('returns false when properties.cluster is null', () => {
    const feature = makeFeature({
      properties: { cluster: null },
    })
    expect(isClusterFeature(feature)).toBe(false)
  })

  it('returns false when properties is null', () => {
    const feature = {
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [0, 0],
      },
      properties: null,
    } as unknown as GeoJSONFeature
    expect(isClusterFeature(feature)).toBe(false)
  })

  it('returns false when properties is undefined', () => {
    const feature = {
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [0, 0],
      },
    } as unknown as GeoJSONFeature
    expect(isClusterFeature(feature)).toBe(false)
  })
})

describe('deepMerge', () => {
  it('performs nested object merge', () => {
    const target = {
      a: 1,
      b: { c: 2, d: 3 },
    }
    const source = {
      b: { c: 10 },
    }
    const result = deepMerge(target, source)

    expect(result).toEqual({
      a: 1,
      b: { c: 10, d: 3 },
    })
  })

  it('replaces arrays entirely (does not merge)', () => {
    const target = {
      items: [1, 2, 3],
    }
    const source = {
      items: [4, 5],
    }
    const result = deepMerge(target, source)

    expect(result.items).toEqual([4, 5])
  })

  it('ignores undefined values in source', () => {
    const target = {
      a: 1,
      b: 2,
    }
    const source = {
      a: undefined,
      b: 3,
    }
    const result = deepMerge(target, source)

    expect(result).toEqual({
      a: 1, // Not overwritten by undefined
      b: 3,
    })
  })

  it('handles empty target', () => {
    const target = {}
    const source = {
      a: 1,
      b: { c: 2 },
    }
    const result = deepMerge(target, source)

    expect(result).toEqual({
      a: 1,
      b: { c: 2 },
    })
  })

  it('handles empty source', () => {
    const target = {
      a: 1,
      b: { c: 2 },
    }
    const source = {}
    const result = deepMerge(target, source)

    expect(result).toEqual({
      a: 1,
      b: { c: 2 },
    })
  })

  it('handles deeply nested objects', () => {
    const target = {
      level1: {
        level2: {
          level3: {
            value: 'original',
          },
        },
      },
    }
    const source = {
      level1: {
        level2: {
          level3: {
            value: 'updated',
          },
        },
      },
    }
    const result = deepMerge(target, source)

    expect(result.level1.level2.level3.value).toBe('updated')
  })

  it('does not mutate the original target', () => {
    const target = {
      a: 1,
      b: { c: 2 },
    }
    const source = {
      b: { c: 10 },
    }

    deepMerge(target, source)

    expect(target.b.c).toBe(2) // Original unchanged
  })

  it('handles null values in source as replacements', () => {
    const target = {
      a: { b: 1 },
    }
    const source = {
      a: null as any,
    }
    const result = deepMerge(target, source)

    // null is not an object, so it replaces
    expect(result.a).toBeNull()
  })
})

describe('clusterRenderDefault', () => {
  it('sets textContent to point_count', () => {
    const element = document.createElement('div')
    const props = { point_count: 42 }

    clusterRenderDefault(element, props)

    expect(element.textContent).toBe('42')
  })

  it('applies expected styles', () => {
    const element = document.createElement('div')
    const props = { point_count: 5 }

    clusterRenderDefault(element, props)

    expect(element.style.backgroundColor).toBe('red')
    expect(element.style.borderRadius).toBe('100%')
    expect(element.style.justifyContent).toBe('center')
    expect(element.style.alignItems).toBe('center')
    expect(element.style.display).toBe('flex')
    expect(element.style.color).toBe('white')
    expect(element.style.width).toBe('38px')
    expect(element.style.height).toBe('38px')
    expect(element.style.cursor).toBe('pointer')
  })
})

describe('markerRenderDefault', () => {
  it('applies blue circle styles', () => {
    const element = document.createElement('div')
    const markerSize = 24

    markerRenderDefault(element, markerSize)

    expect(element.style.backgroundColor).toBe('blue')
    expect(element.style.borderRadius).toBe('100%')
    expect(element.style.cursor).toBe('pointer')
  })

  it('uses markerSize for dimensions', () => {
    const element = document.createElement('div')
    const markerSize = 32

    markerRenderDefault(element, markerSize)

    expect(element.style.width).toBe('32px')
    expect(element.style.height).toBe('32px')
  })

  it('handles different marker sizes', () => {
    const element = document.createElement('div')

    markerRenderDefault(element, 16)
    expect(element.style.width).toBe('16px')
    expect(element.style.height).toBe('16px')

    markerRenderDefault(element, 48)
    expect(element.style.width).toBe('48px')
    expect(element.style.height).toBe('48px')
  })
})

describe('pinMarkerRenderDefault', () => {
  it('returns Marker with anchor: bottom', () => {
    const coords: [number, number] = [1.5, 48.5]
    const offset = new maplibre.Point(0, 0)

    const marker = pinMarkerRenderDefault(coords, offset)

    expect(marker).toBeInstanceOf(maplibre.Marker)
    // The Marker is configured with anchor: 'bottom'
    // We can verify setLngLat was called
    expect(marker.setLngLat).toHaveBeenCalledWith(coords)
  })

  it('applies offset via setOffset', () => {
    const coords: [number, number] = [2.5, 49.5]
    const offset = new maplibre.Point(10, -20)

    const marker = pinMarkerRenderDefault(coords, offset)

    expect(marker.setOffset).toHaveBeenCalledWith(offset)
  })

  it('uses correct LngLat coordinates', () => {
    const coords: [number, number] = [-73.9857, 40.7484]
    const offset = new maplibre.Point(0, 0)

    const marker = pinMarkerRenderDefault(coords, offset)

    expect(marker.setLngLat).toHaveBeenCalledWith(coords)
  })
})
