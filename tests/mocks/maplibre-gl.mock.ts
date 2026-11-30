import { vi } from 'vitest'

vi.mock('maplibre-gl', () => ({
  Map: class {
    addLayer = vi.fn()
    addSource = vi.fn()
    on = vi.fn()
  },
  LngLat: class {
    constructor(public lng: number, public lat: number) {}
  },
  Marker: class {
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
