// dotenv avant tout : NODE_ENV est lu à l'import de ce fichier, avant ConfigModule.forRoot.
import 'dotenv/config';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import * as yml from 'js-yaml';
import { ENV_ENUM } from './config.type';

const env: string = process.env.NODE_ENV ?? ENV_ENUM.DEVELOPEMENT;
// « production » (valeur standard, utilisée aussi par les notifications) et « prod » chargent prod.yml.
const profile =
  env === String(ENV_ENUM.PRODUCTION) || env === 'production'
    ? ENV_ENUM.PRODUCTION
    : ENV_ENUM.DEVELOPEMENT;

const CONFIG_DIR =
  profile === ENV_ENUM.DEVELOPEMENT
    ? join(process.cwd(), 'src', 'config', 'yml')
    : join(__dirname, 'yml');
const PLACEHOLDER = /\$\{([A-Z0-9_]+)\}/g;

// load all config value in yml file
function readYaml(file: string): Record<string, unknown> {
  const path = join(CONFIG_DIR, file);
  if (!existsSync(path)) {
    return {};
  }
  const raw = readFileSync(path, 'utf8');
  return (yml.load(raw) as Record<string, unknown>) ?? {};
}

function deepMerge<T extends Record<string, unknown>>(
  base: T,
  patch: Record<string, unknown>,
): T {
  const out = { ...base } as Record<string, unknown>;
  for (const [k, v] of Object.entries(patch)) {
    if (
      v !== null &&
      typeof v === 'object' &&
      !Array.isArray(v) &&
      typeof out[k] === 'object' &&
      out[k] !== null
    ) {
      out[k] = deepMerge(
        out[k] as Record<string, unknown>,
        v as Record<string, unknown>,
      );
    } else {
      out[k] = v;
    }
  }
  return out as T;
}

// replace each "${VAR_NAME}" by process.env.VAR_NAME (return "" if empty)
function interpolateEnvPlaceholders(value: unknown): unknown {
  if (typeof value === 'string') {
    return value.replace(
      PLACEHOLDER,
      (_, name: string) => process.env[name] ?? '',
    );
  }
  if (Array.isArray(value)) {
    return value.map(interpolateEnvPlaceholders);
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = interpolateEnvPlaceholders(v);
    }
    return out;
  }
  return value;
}

export default (): Record<string, unknown> => {
  let finalYaml = readYaml('default.yml');
  finalYaml = deepMerge(finalYaml, readYaml(`${profile}.yml`));
  finalYaml = interpolateEnvPlaceholders(finalYaml) as Record<string, unknown>;

  return finalYaml;
};
