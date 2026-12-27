/** Detiene el arranque si falta configuración imprescindible. */
export function validateEnv(env: Record<string, unknown>) {
  const errors: string[] = [];
  if (!env.DATABASE_URL) errors.push('DATABASE_URL es obligatoria');
  if (typeof env.JWT_SECRET !== 'string' || env.JWT_SECRET.length < 32) {
    errors.push('JWT_SECRET es obligatoria (mínimo 32 caracteres)');
  }
  if (errors.length) {
    throw new Error(`Configuración inválida: ${errors.join('; ')}`);
  }
  return env;
}
