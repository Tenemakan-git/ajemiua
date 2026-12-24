import { ConsoleLogger, Injectable, LogLevel, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const NEST_LOG_LEVELS_ORDERED: readonly LogLevel[] = [
  'verbose',
  'debug',
  'log',
  'warn',
  'error',
];

const FALLBACK_ENABLED_LOG_LEVELS: LogLevel[] = ['log', 'warn', 'error'];
const DEFAULT_LOGGER_CONTEXT = 'Application';

function buildEnabledLogLevelsForConsole(
  configService?: ConfigService,
): LogLevel[] {
  const logYamlLevel = configService?.get<string>('logging.level');
  const logEnvLevel = process.env.LOG_LEVEL;

  const configuredLevelName = logYamlLevel?.trim() ?? logEnvLevel ?? 'log';
  const nestLevelName =
    configuredLevelName === 'info' ? 'log' : configuredLevelName;

  const indexOfMinimumLevel = NEST_LOG_LEVELS_ORDERED.indexOf(
    nestLevelName as LogLevel,
  );

  if (indexOfMinimumLevel === -1) {
    return FALLBACK_ENABLED_LOG_LEVELS;
  }

  // Ex. "warn" → on active warn + error ; on coupe verbose/debug/log
  return [...NEST_LOG_LEVELS_ORDERED.slice(indexOfMinimumLevel)];
}

@Injectable()
export class LoggerService extends ConsoleLogger {
  constructor(@Optional() configService?: ConfigService) {
    super(DEFAULT_LOGGER_CONTEXT, {
      logLevels: buildEnabledLogLevelsForConsole(configService),
    });
  }
}
