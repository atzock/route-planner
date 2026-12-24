import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
  ORS_API_KEY: { schema: (value) => value ?? '', description: 'API-Key von OpenRouteService' },
  // Angaben für Impressum und Datenschutz, bewusst nicht im Repository.
  IMPRINT_NAME: { schema: (value) => value ?? '', description: 'Vor- und Nachname' },
  IMPRINT_ADDRESS: { schema: (value) => value ?? '', description: 'Anschrift, Zeilen mit ; getrennt' },
  IMPRINT_EMAIL: { schema: (value) => value ?? '', description: 'Kontakt-E-Mail' },
  IMPRINT_PHONE: { schema: (value) => value ?? '', description: 'Telefon, optional' }
});
