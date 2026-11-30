import type { GeoJSONFeature, MapGeoJSONFeature } from 'maplibre-gl'
import { vi } from 'vitest'
import { MockGeoJSONSource } from './maplibre-gl.mock'

export interface CreateMockMapOptions {
  /**
   * Current zoom level returned by getZoom(). Default: 10.
   */
  zoom?: number

  /**
   * Features returned by querySourceFeatures(). Default: [].
   */
  features?: MapGeoJSONFeature[]

  /**
   * Whether isSourceLoaded() returns true. Default: true.
   */
  sourceLoaded?: boolean

  /**
   * Custom source returned by getSource(). If not provided, uses MockGeoJSONSource.
   */
  source?: MockGeoJSONSource | null
}

export interface MockMap {
  addLayer: ReturnType<typeof vi.fn>
  addSource: ReturnType<typeof vi.fn>
  fitBounds: ReturnType<typeof vi.fn>
  getSource: ReturnType<typeof vi.fn>
  getZoom: ReturnType<typeof vi.fn>
  isSourceLoaded: ReturnType<typeof vi.fn>
  off: ReturnType<typeof vi.fn>
  on: ReturnType<typeof vi.fn>
  querySourceFeatures: ReturnType<typeof vi.fn>
  removeLayer: ReturnType<typeof vi.fn>
}

/**
 * Creates a mocked MapLibre Map instance with configurable behavior.
 *
 * @param options - Configuration options for the mock map.
 * @returns A mocked Map instance with vi.fn() methods.
 */
export function createMockMap(options: CreateMockMapOptions = {}): MockMap {
  const {
    zoom = 10,
    features = [],
    sourceLoaded = true,
    source,
  } = options

  const mockSource = source ?? new MockGeoJSONSource()

  return {
    addLayer: vi.fn(),
    addSource: vi.fn(),
    fitBounds: vi.fn(),
    getSource: vi.fn(() => mockSource),
    getZoom: vi.fn(() => zoom),
    isSourceLoaded: vi.fn(() => sourceLoaded),
    off: vi.fn(),
    on: vi.fn(),
    querySourceFeatures: vi.fn(() => features),
    removeLayer: vi.fn(),
  }
}

/**
 * Creates a minimal GeoJSONFeature for testing.
 *
 * @param overrides - Partial feature properties to override defaults.
 * @returns A GeoJSONFeature suitable for testing.
 */
export function makeFeature(
  overrides: Partial<GeoJSONFeature> & { properties?: Record<string, unknown> } = {},
): GeoJSONFeature {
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

/**
 * Creates a minimal MapGeoJSONFeature for testing (includes source/sourceLayer).
 *
 * @param overrides - Partial feature properties to override defaults.
 * @returns A MapGeoJSONFeature suitable for testing.
 */
export function makeMapFeature(
  overrides: Partial<MapGeoJSONFeature> & { properties?: Record<string, unknown> } = {},
): MapGeoJSONFeature {
  return {
    type: 'Feature',
    id: undefined,
    geometry: {
      type: 'Point',
      coordinates: [0, 0],
    },
    properties: {},
    source: 'test-source',
    sourceLayer: '',
    state: {},
    ...overrides,
  } as unknown as MapGeoJSONFeature
}

/**
 * Creates a cluster feature with standard cluster properties.
 *
 * @param clusterId - The cluster ID (feature.id).
 * @param pointCount - Number of points in the cluster.
 * @param coordinates - [lng, lat] coordinates. Default: [0, 0].
 * @returns A MapGeoJSONFeature representing a cluster.
 */
export function makeClusterFeature(
  clusterId: number,
  pointCount: number,
  coordinates: [number, number] = [0, 0],
): MapGeoJSONFeature {
  return makeMapFeature({
    id: clusterId,
    geometry: {
      type: 'Point',
      coordinates,
    },
    properties: {
      cluster: true,
      cluster_id: clusterId,
      point_count: pointCount,
      point_count_abbreviated: pointCount,
    },
  })
}
