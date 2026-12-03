import type { Property } from '../../../lib/types';

/** True when there is something of its own to tour. Street view alone lives on the map. */
export const hasTours = (p: Property) => !!(p.hasCinematicTour || p.has3DTour || p.hasVRTour);
