import { vi } from 'vitest'

/**
 * Mocked GeoJSONSource for testing cluster operations.
 * - type: 'geojson'
 * - getClusterLeaves: async vi.fn() returning empty array by default; configure via mockResolvedValue or mockImplementation.
 */
export class MockGeoJSONSource {
  type = 'geojson' as const

  /**
   * Returns cluster leaves. Configure via mockResolvedValue or mockImplementation.
   */
  getClusterLeaves = vi.fn().mockResolvedValue([])
}

vi.mock('maplibre-gl', () => ({
  Map: class {
    addLayer = vi.fn()
    addSource = vi.fn()
    fitBounds = vi.fn()
    getSource = vi.fn(() => new MockGeoJSONSource())
    getZoom = vi.fn(() => 10)
    isSourceLoaded = vi.fn(() => true)
    off = vi.fn()
    on = vi.fn()
    querySourceFeatures = vi.fn(() => [])
    removeLayer = vi.fn()
  },
  LngLat: class {
    constructor(public lng: number, public lat: number) {}
  },
  Marker: class {
    _options: Record<string, unknown>
    constructor(options?: Record<string, unknown>) {
      this._options = options ?? {}
    }

    setLngLat = vi.fn().mockReturnThis()
    setOffset = vi.fn().mockReturnThis()
    addTo = vi.fn().mockReturnThis()
    remove = vi.fn()
    getElement = vi.fn(() => document.createElement('div'))
    getLngLat = vi.fn(() => ({ lng: 0, lat: 0 }))
  },
  Point: class {
    constructor(public x: number, public y: number) {}
  },
}))
