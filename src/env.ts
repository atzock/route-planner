import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
  ORS_API_KEY: { schema: (value) => value ?? '', description: 'API-Key von OpenRouteService' }
});
