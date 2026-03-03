export interface AppConfig {
  environment: 'dev' | 'test' | 'prod';
  awsRegion: string;
  logLevel: 'debug' | 'info' | 'warn' | 'error';
  cognito?: {
    userPoolId: string;
    clientId: string;
  };
}

function getEnv(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function loadConfig(): AppConfig {
  const environment = getEnv('APP_ENV', 'dev') as AppConfig['environment'];
  const awsRegion = getEnv('AWS_REGION');
  const logLevel = (getEnv('LOG_LEVEL', 'info') as AppConfig['logLevel']);

  const userPoolId = process.env.COGNITO_USER_POOL_ID;
  const clientId = process.env.COGNITO_CLIENT_ID;
  const cognito =
    userPoolId && clientId ? { userPoolId, clientId } : undefined;

  return {
    environment,
    awsRegion,
    logLevel,
    cognito,
  };
}

