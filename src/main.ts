import { createApp } from './services/api';
import { loadConfig } from './core/config/config';
import { createPinoLogger } from './adapters/observability/pinoLogger';
import { createCognitoTokenValidator } from './adapters/auth/cognitoTokenValidator';
import { createCognitoAdminDirectory } from './adapters/auth/cognitoAdminDirectory';
import type { ITokenValidator, IAdminUserDirectory } from './ports';

function createStubTokenValidator(): ITokenValidator {
  return {
    async validate() {
      throw new Error('Cognito not configured');
    },
  };
}

function createStubAdminDirectory(): IAdminUserDirectory {
  return {
    async listUsers() {
      return [];
    },
    async addUserToGroup() {
      throw new Error('Cognito not configured');
    },
    async removeUserFromGroup() {
      throw new Error('Cognito not configured');
    },
  };
}

const config = loadConfig();
const logger = createPinoLogger({ level: config.logLevel });

if (!config.cognito) {
  logger.warn('Cognito not configured (COGNITO_USER_POOL_ID, COGNITO_CLIENT_ID). Set both to enable auth and admin.');
}

const tokenValidator = config.cognito
  ? createCognitoTokenValidator(config.cognito)
  : createStubTokenValidator();
const adminDirectory = config.cognito
  ? createCognitoAdminDirectory({
      userPoolId: config.cognito.userPoolId,
      region: config.awsRegion,
    })
  : createStubAdminDirectory();

const app = createApp({
  tokenValidator,
  adminDirectory,
  logger,
});

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => {
  logger.info('API listening', { port });
});
