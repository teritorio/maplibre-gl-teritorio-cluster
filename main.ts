import type { LngLatLike, PointLike } from 'maplibre-gl'

import * as maplibregl from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'

import { TeritorioCluster, unfoldedClusterRenderSmart as unfoldedClusterRender } from './src/index'

import 'maplibre-gl/dist/maplibre-gl.css'

maplibregl.setWorkerUrl(workerUrl)

let clusterLayer: TeritorioCluster | undefined

function markerRender(element: HTMLDivElement, markerSize: number, feature: GeoJSON.Feature): void {
  element.textContent = String(feature.properties?.mag)

  Object.assign(element.style, {
    backgroundColor: 'green',
    borderRadius: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    display: 'flex',
    color: 'white',
    width: `${markerSize}px`,
    height: `${markerSize}px`,
    cursor: 'pointer',
  })
}

function pinMarkerRender(coords: LngLatLike, offset: PointLike): maplibregl.Marker {
  return new maplibregl.Marker({
    scale: 1.3,
    color: '#f44336',
    anchor: 'bottom',
  })
    .setLngLat(coords)
    .setOffset(offset)
}

function clusterRender(element: HTMLDivElement, props: GeoJSON.GeoJsonProperties): void {
  element.innerHTML = props?.point_count.toLocaleString()

  Object.assign(element.style, {
    backgroundColor: 'white',
    borderRadius: '100%',
    border: '2px solid green',
    justifyContent: 'center',
    alignItems: 'center',
    display: 'flex',
    color: 'black',
    width: '60px',
    height: '60px',
    cursor: 'pointer',
  })
}

async function loadData(geojson: GeoJSON.FeatureCollection, map: maplibregl.Map): Promise<void> {
  const urlInput = document.getElementById('custom-url') as HTMLInputElement
  const url = urlInput.value

  if (!url)
    return

  const vidoGeojson = await fetch(url, { method: 'GET' }).then(res => res.json())
  const source = map.getSource('earthquakes') as maplibregl.GeoJSONSource

  source.setData({
    type: 'FeatureCollection',
    features: [
      ...geojson.features,
      ...vidoGeojson.features,
    ],
  })
}

function removeData(geojson: GeoJSON.FeatureCollection, map: maplibregl.Map): void {
  const source = map.getSource('earthquakes') as maplibregl.GeoJSONSource

  source.setData({
    type: 'FeatureCollection',
    features: geojson.features,
  })
}

async function selectFeature(map: maplibregl.Map): Promise<void> {
  const featureIdInput = document.getElementById('feature-id') as HTMLInputElement
  const id = featureIdInput.value

  if (!id)
    return

  const source = map.getSource('earthquakes') as maplibregl.GeoJSONSource
  const data = await source.getData()
  const features = (data as GeoJSON.FeatureCollection).features
  const feature = features.find(f => (f.properties?.id || f.properties?.metadata?.id || f.id) === id)

  if (!feature) {
    console.error('Feature not found !')
    return
  }

  clusterLayer?.setSelectedFeature(feature)
}

async function main(): Promise<void> {
  const geojson = await fetch('https://maplibre.org/maplibre-gl-js/docs/assets/earthquakes.geojson', { method: 'GET' }).then(res => res.json())

  const map = new maplibregl.Map({
    hash: true,
    container: 'map',
    style: 'https://api.maptiler.com/maps/openstreetmap/style.json?key=hqrbV59Y4PPzIfzhWRGC',
  })

  map.addControl(new maplibregl.NavigationControl())

  map.on('load', () => {
    map.addSource('earthquakes', {
      type: 'geojson',
      data: geojson,
      cluster: true,
      clusterRadius: 80,
      clusterMaxZoom: 22,
      maxzoom: 24,
    })

    clusterLayer = new TeritorioCluster(
      'teritorio-cluster',
      'earthquakes',
      {
        clusterRender,
        fitBoundsOptions: {
          padding: {
            top: 57,
            bottom: 20,
            left: 20,
            right: 20,
          },
        },
        markerRender,
        markerSize: 28,
        unfoldedClusterRender,
        pinMarkerRender,
      },
    )

    map.addLayer(clusterLayer)

    clusterLayer.addEventListener('feature-click', (e) => {
      // eslint-disable-next-line no-console
      console.log((e as CustomEvent).detail.selectedFeature)
    })

    document.getElementById('load-data')?.addEventListener('click', () => loadData(geojson, map))
    document.getElementById('remove-data')?.addEventListener('click', () => removeData(geojson, map))
    document.getElementById('select-feature')?.addEventListener('click', () => selectFeature(map))
  })
}

main()
