import type { GeoJSONFeature, Map as MapGL } from 'maplibre-gl'
import * as maplibre from 'maplibre-gl'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TeritorioCluster } from '../src/index'
import { createMockMap, makeClusterFeature, makeFeature, makeMapFeature } from './mocks/helpers'
import { MockGeoJSONSource } from './mocks/maplibre-gl.mock'

describe('teritorioCluster initialization', () => {
  it('should initialize with default values', () => {
    const teritorioCluster = new TeritorioCluster('layerId', 'sourceId')
    const opts = (teritorioCluster as any).opts

    expect(teritorioCluster.id).toBe('layerId')
    expect(opts.clusterMaxZoom).toBe(17)
    expect(opts.clusterMinZoom).toBe(0)
    expect(opts.markerSize).toBe(24)
    expect(opts.unfoldedClusterMaxLeaves).toBe(7)
    expect(opts.fitBoundsOptions).toEqual({ padding: 20 })
    expect(opts.initialFeature).toBeUndefined()
    expect(typeof opts.clusterRender).toBe('function')
    expect(typeof opts.getFeatureId).toBe('function')
    expect(typeof opts.markerRender).toBe('function')
    expect(typeof opts.pinMarkerRender).toBe('function')
    expect(typeof opts.unfoldedClusterRender).toBe('function')
  })

  it('should initialize with user values', () => {
    const teritorioCluster = new TeritorioCluster(
      'layerId',
      'sourceId',
      {
        clusterMaxZoom: 22,
        clusterMinZoom: 2,
        clusterRender: vi.fn(),
        fitBoundsOptions: {
          padding: {
            top: 57,
            bottom: 20,
            left: 20,
            right: 20,
          },
        },
        markerRender: vi.fn(),
        markerSize: 28,
        unfoldedClusterRender: vi.fn(),
        unfoldedClusterMaxLeaves: 8,
        pinMarkerRender: vi.fn(),
      },
    )
    const opts = (teritorioCluster as any).opts

    expect(teritorioCluster.id).toBe('layerId')
    expect(opts.clusterMaxZoom).toBe(22)
    expect(opts.clusterMinZoom).toBe(2)
    expect(opts.markerSize).toBe(28)
    expect(opts.unfoldedClusterMaxLeaves).toBe(8)
    expect(opts.fitBoundsOptions).toEqual({
      padding: {
        top: 57,
        bottom: 20,
        left: 20,
        right: 20,
      },
    })
    expect(opts.initialFeature).toBeUndefined()
    expect(typeof opts.clusterRender).toBe('function')
    expect(typeof opts.markerRender).toBe('function')
    expect(typeof opts.pinMarkerRender).toBe('function')
    expect(typeof opts.unfoldedClusterRender).toBe('function')
  })
})

describe('onAdd', () => {
  it('should store map ref, register listeners, and call setSource', () => {
    const mockSource = new MockGeoJSONSource()
    const mockMap = createMockMap({ source: mockSource })
    const teritorioCluster = new TeritorioCluster('layerId', 'sourceId')

    teritorioCluster.onAdd(mockMap as unknown as MapGL)

    // Stores map reference
    expect((teritorioCluster as any).map).toBe(mockMap)

    // Stores source reference
    expect((teritorioCluster as any).source).toBe(mockSource)

    // Registers sourcedata listener
    expect(mockMap.on).toHaveBeenCalledWith('sourcedata', expect.any(Function))

    // Registers moveend listener
    expect(mockMap.on).toHaveBeenCalledWith('moveend', expect.any(Function))

    // Registers zoom listener
    expect(mockMap.on).toHaveBeenCalledWith('zoom', expect.any(Function))

    // Calls addLayer for the hidden circle layer
    expect(mockMap.addLayer).toHaveBeenCalledWith({
      id: 'layerId-hidden',
      type: 'circle',
      source: 'sourceId',
      paint: {
        'circle-color': 'transparent',
      },
    })
  })

  it('should throw if source does not exist', () => {
    const mockMap = createMockMap()
    mockMap.getSource = vi.fn(() => null)

    const teritorioCluster = new TeritorioCluster('layerId', 'sourceId')

    expect(() => teritorioCluster.onAdd(mockMap as unknown as MapGL))
      .toThrow('Source sourceId is missing.')
  })

  it('should throw if source is not type geojson', () => {
    const mockMap = createMockMap()
    mockMap.getSource = vi.fn(() => ({ type: 'vector' }))

    const teritorioCluster = new TeritorioCluster('layerId', 'sourceId')

    expect(() => teritorioCluster.onAdd(mockMap as unknown as MapGL))
      .toThrow('Source sourceId is not a GeoJSON.')
  })
})

describe('onRemove', () => {
  let mockMap: ReturnType<typeof createMockMap>
  let teritorioCluster: TeritorioCluster

  beforeEach(() => {
    mockMap = createMockMap()
    teritorioCluster = new TeritorioCluster('layerId', 'sourceId')
    teritorioCluster.onAdd(mockMap as unknown as MapGL)
  })

  it('should unregister listeners and remove markers', () => {
    // Add a marker to markersOnScreen
    const mockMarker = new maplibre.Marker()
    ;(teritorioCluster as any).markersOnScreen.set('marker-1', mockMarker)

    teritorioCluster.onRemove()

    // Unregisters sourcedata listener
    expect(mockMap.off).toHaveBeenCalledWith('sourcedata', expect.any(Function))

    // Unregisters moveend listener
    expect(mockMap.off).toHaveBeenCalledWith('moveend', expect.any(Function))

    // Unregisters zoom listener
    expect(mockMap.off).toHaveBeenCalledWith('zoom', expect.any(Function))

    // Removes all screen markers
    expect(mockMarker.remove).toHaveBeenCalled()

    // Removes hidden layer
    expect(mockMap.removeLayer).toHaveBeenCalledWith('layerId-hidden')

    // Clears internal state
    expect((teritorioCluster as any).map).toBeNull()
    expect((teritorioCluster as any).source).toBeNull()
    expect((teritorioCluster as any).markersOnScreen.size).toBe(0)
    expect((teritorioCluster as any).clusterLeaves.size).toBe(0)
    expect((teritorioCluster as any).featuresMap.size).toBe(0)
    expect((teritorioCluster as any).selectedFeatureId).toBeNull()
    expect((teritorioCluster as any).pendingSelectedFeature).toBeNull()
  })

  it('should remove pin marker if present', () => {
    const pinMarker = new maplibre.Marker()
    ;(teritorioCluster as any).pinMarker = pinMarker

    teritorioCluster.onRemove()

    expect(pinMarker.remove).toHaveBeenCalled()
    expect((teritorioCluster as any).pinMarker).toBeNull()
  })

  it('should be a no-op when map is null', () => {
    // First removal
    teritorioCluster.onRemove()
    expect((teritorioCluster as any).map).toBeNull()

    // Second removal should not throw
    expect(() => teritorioCluster.onRemove()).not.toThrow()
  })
})

describe('setBoundsOptions', () => {
  it('should update fitBoundsOptions at runtime', () => {
    const teritorioCluster = new TeritorioCluster('layerId', 'sourceId')

    teritorioCluster.setBoundsOptions({ padding: 50, maxZoom: 15 })

    expect((teritorioCluster as any).opts.fitBoundsOptions).toEqual({
      padding: 50,
      maxZoom: 15,
    })
  })
})

describe('resetSelectedFeature', () => {
  it('should clear selected feature id and pending selection', () => {
    const mockMap = createMockMap()
    const teritorioCluster = new TeritorioCluster('layerId', 'sourceId')
    teritorioCluster.onAdd(mockMap as unknown as MapGL)

    // Set up some selection state
    ;(teritorioCluster as any).selectedFeatureId = 'some-id'
    ;(teritorioCluster as any).pendingSelectedFeature = makeFeature({ id: 'pending' })
    ;(teritorioCluster as any).pinMarker = new maplibre.Marker()

    teritorioCluster.resetSelectedFeature()

    expect((teritorioCluster as any).selectedFeatureId).toBeNull()
    expect((teritorioCluster as any).pendingSelectedFeature).toBeNull()
    expect((teritorioCluster as any).pinMarker).toBeNull()
  })

  it('should be a no-op when no selection exists', () => {
    const mockMap = createMockMap()
    const teritorioCluster = new TeritorioCluster('layerId', 'sourceId')
    teritorioCluster.onAdd(mockMap as unknown as MapGL)

    // No selection, no pin marker
    expect((teritorioCluster as any).selectedFeatureId).toBeNull()
    expect((teritorioCluster as any).pinMarker).toBeNull()

    // Should not throw
    expect(() => teritorioCluster.resetSelectedFeature()).not.toThrow()
  })
})

describe('render methods', () => {
  it('renderCluster should create element with correct id and call clusterRender callback', () => {
    const clusterRenderMock = vi.fn()
    const teritorioCluster = new TeritorioCluster('layerId', 'sourceId', {
      clusterRender: clusterRenderMock,
    })

    const props = { cluster: true, point_count: 5, cluster_id: 123 }
    const element = (teritorioCluster as any).renderCluster('cluster-123', props)

    expect(element).toBeInstanceOf(HTMLDivElement)
    expect(element.id).toBe('cluster-123')
    expect(clusterRenderMock).toHaveBeenCalledOnce()
    expect(clusterRenderMock).toHaveBeenCalledWith(element, props)
  })

  it('renderUnfoldedCluster should create element with correct class and call unfoldedClusterRender callback', () => {
    const unfoldedClusterRenderMock = vi.fn()
    const markerRenderMock = vi.fn()
    const teritorioCluster = new TeritorioCluster('layerId', 'sourceId', {
      unfoldedClusterRender: unfoldedClusterRenderMock,
      markerRender: markerRenderMock,
      markerSize: 24,
    })

    const leaves = [
      makeMapFeature({ id: 'feat-1' }),
      makeMapFeature({ id: 'feat-2' }),
    ]

    const element = (teritorioCluster as any).renderUnfoldedCluster('cluster-456', leaves)

    expect(element).toBeInstanceOf(HTMLDivElement)
    expect(element.id).toBe('cluster-456')
    expect(element.classList.contains('teritorio-unfolded-cluster')).toBe(true)
    expect(unfoldedClusterRenderMock).toHaveBeenCalledOnce()
    expect(unfoldedClusterRenderMock).toHaveBeenCalledWith(
      element,
      leaves,
      24,
      expect.any(Function),
      expect.any(Function),
    )
  })

  it('renderMarker should create element with correct id and call markerRender callback', () => {
    const markerRenderMock = vi.fn()
    const teritorioCluster = new TeritorioCluster('layerId', 'sourceId', {
      markerRender: markerRenderMock,
      markerSize: 32,
    })

    const feature: GeoJSONFeature = {
      id: 'feat-1',
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [0, 0],
      },
      properties: {},
    }

    const element = (teritorioCluster as any).renderMarker(feature)

    expect(element).toBeInstanceOf(HTMLDivElement)
    expect(element.id).toBe('feat-1')
    expect(markerRenderMock).toHaveBeenCalledOnce()
    expect(markerRenderMock).toHaveBeenCalledWith(element, 32, feature)
  })
})

describe('featureClickHandler', () => {
  it('should dispatch feature-click CustomEvent with selected feature', () => {
    const mockMap = createMockMap()
    const teritorioCluster = new TeritorioCluster('layerId', 'sourceId')
    teritorioCluster.onAdd(mockMap as unknown as MapGL)

    const feature: GeoJSONFeature = {
      id: 'feat-click-1',
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [0, 0],
      },
      properties: {},
    }

    const eventListener = vi.fn()
    teritorioCluster.addEventListener('feature-click', eventListener)

    // Create a real DOM element to serve as currentTarget
    const targetElement = document.createElement('div')
    const clickEvent = new MouseEvent('click', { bubbles: true })
    Object.defineProperty(clickEvent, 'currentTarget', { value: targetElement })

    ;(teritorioCluster as any).featureClickHandler(clickEvent, feature)

    expect(eventListener).toHaveBeenCalledOnce()
    const customEvent = eventListener.mock.calls[0][0] as CustomEvent
    expect(customEvent.type).toBe('feature-click')
    expect(customEvent.detail.selectedFeature).toBe(feature)
  })

  it('should not dispatch event if feature is already selected', () => {
    const teritorioCluster = new TeritorioCluster('layerId', 'sourceId')
    const feature: GeoJSONFeature = {
      id: 'feat-already-selected',
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [0, 0],
      },
      properties: {},
    }

    // Set the feature as already selected
    ;(teritorioCluster as any).selectedFeatureId = 'feat-already-selected'

    const eventListener = vi.fn()
    teritorioCluster.addEventListener('feature-click', eventListener)

    const targetElement = document.createElement('div')
    const clickEvent = new MouseEvent('click', { bubbles: true })
    Object.defineProperty(clickEvent, 'currentTarget', { value: targetElement })

    ;(teritorioCluster as any).featureClickHandler(clickEvent, feature)

    expect(eventListener).not.toHaveBeenCalled()
  })

  it('should not dispatch event if currentTarget is not HTMLElement', () => {
    const teritorioCluster = new TeritorioCluster('layerId', 'sourceId')
    const feature: GeoJSONFeature = {
      id: 'feat-no-target',
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [0, 0],
      },
      properties: {},
    }

    const eventListener = vi.fn()
    teritorioCluster.addEventListener('feature-click', eventListener)

    // Event without valid currentTarget
    const clickEvent = new MouseEvent('click', { bubbles: true })

    ;(teritorioCluster as any).featureClickHandler(clickEvent, feature)

    expect(eventListener).not.toHaveBeenCalled()
  })
})

describe('getFeatureId option', () => {
  it('should use custom getFeatureId for marker element id', () => {
    const markerRenderMock = vi.fn()
    const customGetFeatureId = vi.fn((feature: GeoJSONFeature) => `custom-${feature.properties.myId}`)
    const teritorioCluster = new TeritorioCluster('layerId', 'sourceId', {
      markerRender: markerRenderMock,
      getFeatureId: customGetFeatureId,
    })

    const feature: GeoJSONFeature = {
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [0, 0],
      },
      properties: { myId: 'abc123' },
    }

    const element = (teritorioCluster as any).renderMarker(feature)

    expect(customGetFeatureId).toHaveBeenCalledWith(feature)
    expect(element.id).toBe('custom-abc123')
  })

  it('should use custom getFeatureId for feature matching', () => {
    const customGetFeatureId = (feature: GeoJSONFeature) => {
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

    const teritorioCluster = new TeritorioCluster('layerId', 'sourceId', {
      getFeatureId: customGetFeatureId,
    })

    // Populate featuresMap with a feature using metadata.id
    const feature: GeoJSONFeature = {
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [0, 0],
      },
      properties: {
        metadata: JSON.stringify({ id: 'vido-123' }),
      },
    }

    ;(teritorioCluster as any).featuresMap.set('vido-123', feature)

    const match = (teritorioCluster as any).findFeature('vido-123')
    expect(match).toBe(feature)
  })
})

describe('renderCustom integration', () => {
  let mockMap: ReturnType<typeof createMockMap>
  let mockSource: MockGeoJSONSource

  beforeEach(() => {
    mockSource = new MockGeoJSONSource()
    mockMap = createMockMap({ source: mockSource })
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('should render cluster element when leaves > unfoldedClusterMaxLeaves', async () => {
    const clusterFeature = makeClusterFeature(1, 10)
    const leaves = Array.from({ length: 10 }, (_, i) => makeMapFeature({ id: `leaf-${i}` }))

    mockMap.querySourceFeatures = vi.fn(() => [clusterFeature])
    mockSource.getClusterLeaves = vi.fn().mockResolvedValue(leaves)

    const clusterRenderMock = vi.fn()
    const teritorioCluster = new TeritorioCluster('layerId', 'sourceId', {
      clusterRender: clusterRenderMock,
      unfoldedClusterMaxLeaves: 7,
      clusterMinZoom: 0,
    })

    teritorioCluster.onAdd(mockMap as unknown as MapGL)

    // Trigger renderCustom via onSourceData
    const onSourceData = (teritorioCluster as any).onSourceData
    await onSourceData({ isSourceLoaded: true, sourceId: 'sourceId', sourceDataType: 'content' })

    // Wait for async operations
    await new Promise(resolve => setTimeout(resolve, 0))

    // Should have called clusterRender (collapsed cluster)
    expect(clusterRenderMock).toHaveBeenCalled()
  })

  it('should render unfolded cluster when leaves <= unfoldedClusterMaxLeaves and zoom >= clusterMinZoom', async () => {
    const clusterFeature = makeClusterFeature(1, 3)
    const leaves = [
      makeMapFeature({ id: 'leaf-1' }),
      makeMapFeature({ id: 'leaf-2' }),
      makeMapFeature({ id: 'leaf-3' }),
    ]

    mockMap.getZoom = vi.fn(() => 15) // Above clusterMinZoom
    mockMap.querySourceFeatures = vi.fn(() => [clusterFeature])
    mockSource.getClusterLeaves = vi.fn().mockResolvedValue(leaves)

    const unfoldedClusterRenderMock = vi.fn()
    const teritorioCluster = new TeritorioCluster('layerId', 'sourceId', {
      unfoldedClusterRender: unfoldedClusterRenderMock,
      unfoldedClusterMaxLeaves: 7,
      clusterMinZoom: 10,
      clusterMaxZoom: 17,
    })

    teritorioCluster.onAdd(mockMap as unknown as MapGL)

    const onSourceData = (teritorioCluster as any).onSourceData
    await onSourceData({ isSourceLoaded: true, sourceId: 'sourceId', sourceDataType: 'content' })

    await new Promise(resolve => setTimeout(resolve, 0))

    expect(unfoldedClusterRenderMock).toHaveBeenCalled()
  })

  it('should render unfolded cluster at clusterMaxZoom regardless of leaf count', async () => {
    const clusterFeature = makeClusterFeature(1, 100) // Many leaves
    const leaves = Array.from({ length: 100 }, (_, i) => makeMapFeature({ id: `leaf-${i}` }))

    mockMap.getZoom = vi.fn(() => 17) // At clusterMaxZoom
    mockMap.querySourceFeatures = vi.fn(() => [clusterFeature])
    mockSource.getClusterLeaves = vi.fn().mockResolvedValue(leaves)

    const unfoldedClusterRenderMock = vi.fn()
    const clusterRenderMock = vi.fn()
    const teritorioCluster = new TeritorioCluster('layerId', 'sourceId', {
      unfoldedClusterRender: unfoldedClusterRenderMock,
      clusterRender: clusterRenderMock,
      unfoldedClusterMaxLeaves: 7,
      clusterMinZoom: 0,
      clusterMaxZoom: 17,
    })

    teritorioCluster.onAdd(mockMap as unknown as MapGL)

    const onSourceData = (teritorioCluster as any).onSourceData
    await onSourceData({ isSourceLoaded: true, sourceId: 'sourceId', sourceDataType: 'content' })

    await new Promise(resolve => setTimeout(resolve, 0))

    // At clusterMaxZoom, all clusters unfold regardless of leaf count
    expect(unfoldedClusterRenderMock).toHaveBeenCalled()
    expect(clusterRenderMock).not.toHaveBeenCalled()
  })

  it('should render cluster element at clusterMaxZoom - 1 when leaves > unfoldedClusterMaxLeaves', async () => {
    const clusterFeature = makeClusterFeature(1, 100) // Many leaves
    const leaves = Array.from({ length: 100 }, (_, i) => makeMapFeature({ id: `leaf-${i}` }))

    mockMap.getZoom = vi.fn(() => 16) // One below clusterMaxZoom
    mockMap.querySourceFeatures = vi.fn(() => [clusterFeature])
    mockSource.getClusterLeaves = vi.fn().mockResolvedValue(leaves)

    const unfoldedClusterRenderMock = vi.fn()
    const clusterRenderMock = vi.fn()
    const teritorioCluster = new TeritorioCluster('layerId', 'sourceId', {
      unfoldedClusterRender: unfoldedClusterRenderMock,
      clusterRender: clusterRenderMock,
      unfoldedClusterMaxLeaves: 7,
      clusterMinZoom: 0,
      clusterMaxZoom: 17,
    })

    teritorioCluster.onAdd(mockMap as unknown as MapGL)

    const onSourceData = (teritorioCluster as any).onSourceData
    await onSourceData({ isSourceLoaded: true, sourceId: 'sourceId', sourceDataType: 'content' })

    await new Promise(resolve => setTimeout(resolve, 0))

    // Below clusterMaxZoom with many leaves → collapsed cluster
    expect(clusterRenderMock).toHaveBeenCalled()
    expect(unfoldedClusterRenderMock).not.toHaveBeenCalled()
  })

  it('should reuse existing markers on re-render (no duplicate creation)', async () => {
    const feature = makeMapFeature({ id: 'feat-1' })
    mockMap.querySourceFeatures = vi.fn(() => [feature])

    const markerRenderMock = vi.fn()
    const teritorioCluster = new TeritorioCluster('layerId', 'sourceId', {
      markerRender: markerRenderMock,
    })

    teritorioCluster.onAdd(mockMap as unknown as MapGL)

    // First render
    const onSourceData = (teritorioCluster as any).onSourceData
    await onSourceData({ isSourceLoaded: true, sourceId: 'sourceId', sourceDataType: 'content' })
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(markerRenderMock).toHaveBeenCalledOnce()

    // Second render with same feature
    await onSourceData({ isSourceLoaded: true, sourceId: 'sourceId', sourceDataType: 'content' })
    await new Promise(resolve => setTimeout(resolve, 0))

    // Should not create a duplicate marker
    expect(markerRenderMock).toHaveBeenCalledOnce()
  })

  it('should remove markers no longer in viewport', async () => {
    const feature1 = makeMapFeature({ id: 'feat-1' })
    const feature2 = makeMapFeature({ id: 'feat-2' })

    mockMap.querySourceFeatures = vi.fn(() => [feature1, feature2])

    const teritorioCluster = new TeritorioCluster('layerId', 'sourceId')
    teritorioCluster.onAdd(mockMap as unknown as MapGL)

    // First render with both features
    const onSourceData = (teritorioCluster as any).onSourceData
    await onSourceData({ isSourceLoaded: true, sourceId: 'sourceId', sourceDataType: 'content' })
    await new Promise(resolve => setTimeout(resolve, 0))

    expect((teritorioCluster as any).markersOnScreen.size).toBe(2)

    // Second render with only feature1
    mockMap.querySourceFeatures = vi.fn(() => [feature1])
    await onSourceData({ isSourceLoaded: true, sourceId: 'sourceId', sourceDataType: 'content' })
    await new Promise(resolve => setTimeout(resolve, 0))

    // feature2 marker should be removed
    expect((teritorioCluster as any).markersOnScreen.size).toBe(1)
    expect((teritorioCluster as any).markersOnScreen.has('feat-1')).toBe(true)
    expect((teritorioCluster as any).markersOnScreen.has('feat-2')).toBe(false)
  })

  it('should handle empty feature collection without errors', async () => {
    mockMap.querySourceFeatures = vi.fn(() => [])

    const markerRenderMock = vi.fn()
    const teritorioCluster = new TeritorioCluster('layerId', 'sourceId', {
      markerRender: markerRenderMock,
    })

    teritorioCluster.onAdd(mockMap as unknown as MapGL)

    const onSourceData = (teritorioCluster as any).onSourceData

    // Should not throw
    expect(() => onSourceData({ isSourceLoaded: true, sourceId: 'sourceId', sourceDataType: 'content' })).not.toThrow()

    // Wait for async operations
    await new Promise(resolve => setTimeout(resolve, 0))

    // No markers created
    expect(markerRenderMock).not.toHaveBeenCalled()
    expect((teritorioCluster as any).markersOnScreen.size).toBe(0)
  })

  it('should respect zoom exactly at clusterMinZoom: clusters start unfolding', async () => {
    const clusterFeature = makeClusterFeature(1, 3)
    const leaves = [
      makeMapFeature({ id: 'leaf-1' }),
      makeMapFeature({ id: 'leaf-2' }),
      makeMapFeature({ id: 'leaf-3' }),
    ]

    mockMap.getZoom = vi.fn(() => 10) // Exactly at clusterMinZoom
    mockMap.querySourceFeatures = vi.fn(() => [clusterFeature])
    mockSource.getClusterLeaves = vi.fn().mockResolvedValue(leaves)

    const unfoldedClusterRenderMock = vi.fn()
    const clusterRenderMock = vi.fn()
    const teritorioCluster = new TeritorioCluster('layerId', 'sourceId', {
      unfoldedClusterRender: unfoldedClusterRenderMock,
      clusterRender: clusterRenderMock,
      unfoldedClusterMaxLeaves: 7,
      clusterMinZoom: 10, // Same as current zoom
      clusterMaxZoom: 17,
    })

    teritorioCluster.onAdd(mockMap as unknown as MapGL)

    const onSourceData = (teritorioCluster as any).onSourceData
    await onSourceData({ isSourceLoaded: true, sourceId: 'sourceId', sourceDataType: 'content' })
    await new Promise(resolve => setTimeout(resolve, 0))

    // At clusterMinZoom, clusters with <= unfoldedClusterMaxLeaves should unfold
    expect(unfoldedClusterRenderMock).toHaveBeenCalled()
  })
})
