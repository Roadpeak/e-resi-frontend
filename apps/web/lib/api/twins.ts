import { apiClient } from './client';

/** Digital twins: the building models behind the 3D and VR tours. */

export interface TwinWaypoint {
  id: string;
  label: string;
  caption?: string | null;
  route?: string | null;
  posX: number; posY: number; posZ: number;
  lookX: number; lookY: number; lookZ: number;
  floor: number;
  order: number;
  /**
   * A 360° image rendered from this waypoint by the API's bake step, when one
   * exists. Absent on a twin uploaded before panoramas, or one whose bake was
   * skipped — the viewer falls back to the live model in both cases.
   */
  panoramaUrl?: string | null;
  panoramaAt?: string | null;
}

export interface TwinTag {
  id: string;
  title: string;
  body?: string | null;
  posX: number; posY: number; posZ: number;
  floor: number;
}

export type TwinKind = 'BUILDING' | 'UNIT' | 'AMENITY' | 'ROOM';

export interface DigitalTwin {
  id: string;
  /** What this model is of — shown on the switcher tile. */
  label: string;
  kind: TwinKind;
  /** A still for the switcher tile. */
  posterUrl?: string | null;
  isPrimary: boolean;
  order: number;
  meshUrl: string;
  proxyUrl?: string | null;
  scale: number;
  scaleVerified: boolean;
  triangles?: number | null;
  fileSizeBytes?: number | null;
  originX: number; originY: number; originZ: number;
  floors: string[];
  capturedAt?: string | null;
  waypoints: TwinWaypoint[];
  tags: TwinTag[];
}

export interface GlbSummary {
  triangles: number;
  meshes: number;
  materials: number;
  textures: number;
  compression: 'draco' | 'meshopt' | 'none';
  ktx2: boolean;
  bytes: number;
}

/** What came of publishing or shrinking a model. */
export interface ModelJobResult {
  twinId: string;
  bytes: number;
  bytesBefore: number;
  triangles: number;
  /** What is still heavy about it. It is published all the same. */
  warnings: string[];
}

export const twinsApi = {
  /** Every model for a property, the one to open on first. */
  list: (slug: string) => apiClient.get<DigitalTwin[]>(`/properties/${slug}/twin`),

  update: (twinId: string, slug: string, body: Partial<{
    label: string;
    kind: TwinKind;
    posterUrl: string;
    isPrimary: boolean;
    order: number;
    scale: number;
    scaleVerified: boolean;
    floors: string[];
    originX: number; originY: number; originZ: number;
    capturedAt: string;
  }>) => apiClient.patch<DigitalTwin>(`/properties/${slug}/twin/${twinId}`, body),

  remove: (twinId: string, slug: string) =>
    apiClient.delete<{ message: string }>(`/properties/${slug}/twin/${twinId}`),

  addWaypoint: (twinId: string, slug: string, body: {
    label: string; caption?: string; route?: string;
    posX: number; posY: number; posZ: number;
    lookX?: number; lookY?: number; lookZ?: number;
    floor?: number; order?: number;
  }) => apiClient.post<TwinWaypoint>(`/properties/${slug}/twin/${twinId}/waypoints`, body),

  /**
   * Edit a stop in place.
   *
   * Partial: send only what changed. Moving a stop clears its baked panorama
   * server-side, because the image was rendered from the old position; re-aiming
   * does not, because where the camera looks is a viewer-side heading rather
   * than something baked into the sphere.
   */
  updateWaypoint: (slug: string, id: string, body: {
    label?: string; caption?: string; route?: string;
    posX?: number; posY?: number; posZ?: number;
    lookX?: number; lookY?: number; lookZ?: number;
    floor?: number; order?: number;
  }) => apiClient.patch<TwinWaypoint>(`/properties/${slug}/twin/waypoints/${id}`, body),

  /** Save a new order for every stop on the model, in one transaction. */
  reorderWaypoints: (twinId: string, slug: string, ids: string[]) =>
    apiClient.patch<{ message: string }>(
      `/properties/${slug}/twin/${twinId}/waypoints/order`,
      { ids },
    ),

  /** Put an uploaded .glb on the property. Follow the job with followJob(). */
  publish: (slug: string, body: { url: string; twinId?: string; label?: string; twinKind?: TwinKind }) =>
    apiClient.post<{ jobId: string; summary: GlbSummary }>(`/properties/${slug}/twin/mesh`, body),

  /** Make a published model load faster. */
  shrink: (twinId: string, slug: string) => apiClient.post<{ jobId: string }>(`/properties/${slug}/twin/${twinId}/shrink`, {}),

  /** Take a 360° view from every stop. No job when they all have one already. */
  bakePanoramas: (twinId: string, slug: string, opts: { stale?: boolean } = {}) =>
    apiClient.post<{ jobId: string | null; message: string | null }>(
      `/properties/${slug}/twin/${twinId}/panoramas${opts.stale ? '?stale=true' : ''}`,
      {},
    ),

  removeWaypoint: (slug: string, id: string) =>
    apiClient.delete<{ message: string }>(`/properties/${slug}/twin/waypoints/${id}`),

  addTag: (twinId: string, slug: string, body: {
    title: string; body?: string;
    posX: number; posY: number; posZ: number; floor?: number;
  }) => apiClient.post<TwinTag>(`/properties/${slug}/twin/${twinId}/tags`, body),

  removeTag: (slug: string, id: string) =>
    apiClient.delete<{ message: string }>(`/properties/${slug}/twin/tags/${id}`),
};
