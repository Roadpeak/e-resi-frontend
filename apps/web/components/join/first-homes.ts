import type { PropertiesQuery } from '../../lib/api/properties';

/** What "For investors" shows before anything is picked. */
export const FIRST_HOMES: PropertiesQuery = { limit: 4, sortBy: 'featured' };
