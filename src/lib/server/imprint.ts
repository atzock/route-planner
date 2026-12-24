import { IMPRINT_ADDRESS, IMPRINT_EMAIL, IMPRINT_NAME, IMPRINT_PHONE } from '$app/env/private';

export const imprint = () => ({
  name: IMPRINT_NAME.trim(),
  address: IMPRINT_ADDRESS.split(';').map((line) => line.trim()).filter(Boolean),
  email: IMPRINT_EMAIL.trim(),
  phone: IMPRINT_PHONE.trim()
});
