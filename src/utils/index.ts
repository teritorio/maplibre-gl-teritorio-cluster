import type { GeoJSONFeature, Point } from 'maplibre-gl'
import type { GetFeatureId } from '../types'
import * as maplibre from 'maplibre-gl'

/**
 * Determines if a given GeoJSON feature is a cluster.
 *
 * A feature is considered a cluster if its properties contain a `cluster` key.
 *
 * @param feature The GeoJSON feature to check.
 *
 * @returns `true` if the feature is a cluster, otherwise `false`.
 */
export function isClusterFeature(feature: GeoJSONFeature): boolean {
  return Boolean(feature.properties?.cluster)
}

/**
 * Default implementation for extracting a feature ID.
 *
 * This function is used as the default `getFeatureId` option. It follows the
 * GeoJSON spec by preferring `feature.id` when available, then falls back to
 * `properties.id`.
 *
 * @param feature The GeoJSON feature whose ID is to be extracted.
 *
 * @returns The unique identifier as a string.
 *
 * @throws If no valid ID is found in `feature.id` or `properties.id`.
 *
 * @remarks
 * - `feature.id` is the standard GeoJSON unique identifier and takes priority.
 * - Empty string `""` is treated as absent (falls through to `properties.id`).
 * - Numeric `0` is treated as a valid ID.
 *
 * @example
 * // Using the default:
 * const cluster = new TeritorioCluster('layer', 'source')
 *
 * // Custom implementation for Vido-style metadata parsing (or any provider using properties.metadata.id):
 * const cluster = new TeritorioCluster('layer', 'source', {
 *   getFeatureId: (feature) => {
 *     let metadata = feature.properties.metadata
 *     if (typeof metadata === 'string') {
 *       try { metadata = JSON.parse(metadata) } catch { metadata = undefined }
 *     }
 *     const id = metadata?.id ?? feature.properties?.id ?? feature.id
 *     if (id == null) throw new Error('Feature is missing an "id".')
 *     return id.toString()
 *   }
 * })
 */
export const getFeatureIdDefault: GetFeatureId = (feature: GeoJSONFeature): string => {
  // feature.id is the standard GeoJSON unique identifier — prefer it when set
  if (feature.id !== undefined && feature.id !== null && feature.id !== '')
    return feature.id.toString()

  const id = feature.properties?.id
  if (id == null)
    throw new Error('Feature is missing an "id" in feature.id or properties.id.')
  return id.toString()
}

/**
 * Retrieves the ID of a feature, handling both cluster and non-cluster features.
 *
 * For cluster features, returns the `feature.id` assigned by MapLibre's clustering algorithm.
 * For non-cluster features, delegates to the provided `getFeatureId` callback.
 *
 * @param feature The GeoJSON feature whose ID is to be retrieved.
 * @param getFeatureId Callback to extract ID from non-cluster features.
 *
 * @returns The `id` of the feature as a string.
 *
 * @throws If the feature is a cluster and lacks an `id`.
 *
 * @internal
 */
export function resolveFeatureId(feature: GeoJSONFeature, getFeatureId: GetFeatureId): string {
  if (feature.properties.cluster) {
    if (!feature.id)
      throw new Error('Cluster feature is missing "id".')
    return feature.id.toString()
  }

  return getFeatureId(feature)
}

/**
 * Calculates the offset of a pin marker relative to the cluster's center.
 *
 * This is useful for positioning markers in relation to clusters on a map.
 *
 * @param cluster The HTML element representing the cluster.
 * @param marker The HTML element representing the marker.
 *
 * @returns A `Point` representing the offset of the marker relative to the cluster center.
 */
export function calculatePinMarkerOffset(cluster: HTMLElement, marker: HTMLElement): Point {
  const { clusterXCenter, clusterYCenter } = getClusterCenter(cluster)
  const { x, y, height, width } = marker.getBoundingClientRect()
  return new maplibre.Point(x - clusterXCenter + width / 2, y - clusterYCenter + height / 2)
}

/**
 * Applies a set of CSS styles to a given HTML element.
 *
 * @param htmlEl The HTML element to apply the styles to.
 * @param styles An object where the keys are CSS property names and the values are the corresponding CSS values.
 */
export function buildCss(htmlEl: HTMLElement, styles: { [key: string]: string }): void {
  const rules = htmlEl.style

  for (const property in styles)
    rules.setProperty(property, styles[property])
}

/**
 * Helper function to get the center coordinates of a cluster.
 *
 * @param cluster The HTML element representing the cluster.
 *
 * @returns An object containing the center coordinates of the cluster: `clusterXCenter` and `clusterYCenter`.
 */
function getClusterCenter(cluster: HTMLElement): {
  clusterXCenter: number
  clusterYCenter: number
} {
  const { left, right, top, bottom } = cluster.getBoundingClientRect()
  return { clusterXCenter: (left + right) / 2, clusterYCenter: (top + bottom) / 2 }
}
