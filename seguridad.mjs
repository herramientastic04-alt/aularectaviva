// Seguridad: claves, sesiones firmadas y verificación de cuentas de Google.
import { scryptSync, randomBytes, timingSafeEqual, createHmac } from 'node:crypto';
import { ErrorApi } from './util.mjs';

const DURACION_SESION = 1000 * 60 * 60 * 24 * 7; // 7 días

function secreto() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 24) throw new ErrorApi(500, 'Falta configurar SESSION_SECRET en Netlify.');
  return s;
}

export function hashClave(clave) {
  const sal = randomBytes(16);
  const hash = scryptSync(clave, sal, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${sal.toString('base64')}$${hash.toString('base64')}`;
}

export function verificarClave(clave, guardado) {
  if (!guardado || !guardado.startsWith('scrypt$')) return false;
  const [, salB64, hashB64] = guardado.split('$');
  const esperado = Buffer.from(hashB64, 'base64');
  const calculado = scryptSync(clave, Buffer.from(salB64, 'base64'), esperado.length, { N: 16384, r: 8, p: 1 });
  return calculado.length === esperado.length && timingSafeEqual(calculado, esperado);
}

function b64url(buf) {
  return Buffer.from(buf).toString('base64url');
}

export function crearSesion(usuario) {
  const carga = { u: usuario.id, r: usuario.rol, n: usuario.nombre, x: Date.now() + DURACION_SESION };
  const cuerpo = b64url(JSON.stringify(carga));
  const firma = b64url(createHmac('sha256', secreto()).update(cuerpo).digest());
  return `${cuerpo}.${firma}`;
}

export function leerSesion(req) {
  const cab = req.headers.get('authorization') || '';
  const token = cab.startsWith('Bearer ') ? cab.slice(7) : '';
  if (!token || !token.includes('.')) return null;
  const [cuerpo, firma] = token.split('.');
  const esperada = b64url(createHmac('sha256', secreto()).update(cuerpo).digest());
  const a = Buffer.from(firma);
  const b = Buffer.from(esperada);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const carga = JSON.parse(Buffer.from(cuerpo, 'base64url').toString('utf8'));
    if (!carga.x || carga.x < Date.now()) return null;
    return { id: carga.u, rol: carga.r, nombre: carga.n };
  } catch {
    return null;
  }
}

export function exigirSesion(req) {
  const s = leerSesion(req);
  if (!s) throw new ErrorApi(401, 'Tu sesión terminó. Ingresa de nuevo.');
  return s;
}

export function exigirDocente(req) {
  const s = exigirSesion(req);
  if (s.rol !== 'docente') throw new ErrorApi(403, 'Esta acción es solo para docentes.');
  return s;
}

export function esCorreoDocente(email) {
  const lista = (process.env.DOCENTE_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return lista.includes(email.toLowerCase());
}

// Verifica el token de Google Identity Services contra el servicio oficial de Google.
export async function verificarGoogle(credencial) {
  const cliente = process.env.GOOGLE_CLIENT_ID;
  if (!cliente) throw new ErrorApi(400, 'El ingreso con Google no está configurado.');
  if (!credencial || credencial.length > 4096) throw new ErrorApi(400, 'Credencial de Google no válida.');
  const r = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credencial)}`);
  if (!r.ok) throw new ErrorApi(401, 'No fue posible verificar la cuenta de Google.');
  const d = await r.json();
  const emisorValido = d.iss === 'accounts.google.com' || d.iss === 'https://accounts.google.com';
  if (d.aud !== cliente || !emisorValido || String(d.email_verified) !== 'true') {
    throw new ErrorApi(401, 'La cuenta de Google no pudo validarse.');
  }
  return { email: String(d.email).toLowerCase(), nombre: d.name || d.email, sub: d.sub };
}

export function codigoAleatorio(digitos = 6) {
  let c = '';
  const bytes = randomBytes(digitos);
  for (let i = 0; i < digitos; i++) c += String(bytes[i] % 10);
  return c;
}

export function claveTemporal() {
  const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  const b = randomBytes(10);
  let c = '';
  for (let i = 0; i < 10; i++) c += letras[b[i] % letras.length];
  return c;
}

export function hashCodigo(codigo) {
  return createHmac('sha256', secreto()).update(String(codigo)).digest('hex');
}
