import { imprint } from '#lib/server/imprint.ts';

export const load = () => ({ imprint: imprint() });
