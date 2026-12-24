import { openDb } from './schema.ts';

let instance: ReturnType<typeof openDb> | undefined;
export const db = () => (instance ??= openDb());
