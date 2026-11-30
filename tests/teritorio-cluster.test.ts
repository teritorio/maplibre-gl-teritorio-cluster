import type { GeoJSONFeature } from 'maplibre-gl'
import * as maplibre from 'maplibre-gl'
import { describe, expect, it, vi } from 'vitest'
import { TeritorioCluster } from '../src/index'

describe('teritorio cluster class implementation', () => {
  it('should call onAdd when map.addLayer is used', () => {
    const map = new maplibre.Map({ container: 'map' })

    map.on('load', () => {
      map.addSource('earthquakes', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: [],
        },
        cluster: true,
        clusterRadius: 80,
        clusterMaxZoom: 22,
        maxzoom: 24,
      })

      const teritorioLayer = new TeritorioCluster(
        'layerId',
        'sourceId',
        {
          clusterRender: vi.fn(),
          markerRender: vi.fn(),
          unfoldedClusterRender: vi.fn(),
          pinMarkerRender: vi.fn(),
        },
      )
      const onAddSpy = vi.spyOn(teritorioLayer, 'onAdd')

      map.addLayer(teritorioLayer)

      expect(onAddSpy).toHaveBeenCalledOnce()
      expect(onAddSpy).toHaveBeenCalledWith(map)
    })
  })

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
      {
        id: 'feat-1',
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [0, 0],
        },
        properties: {},
      },
      {
        id: 'feat-2',
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [1, 1],
        },
        properties: {},
      },
    ] as any[]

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
    const teritorioCluster = new TeritorioCluster('layerId', 'sourceId')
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
