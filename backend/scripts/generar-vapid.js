import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const webpush = require('web-push');
const claves = webpush.generateVAPIDKeys();

console.log('Agrega esto a backend/.env:\n');
console.log(`VAPID_PUBLIC_KEY=${claves.publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${claves.privateKey}`);
console.log('VAPID_SUBJECT=mailto:soporte@ritualnails.store');
