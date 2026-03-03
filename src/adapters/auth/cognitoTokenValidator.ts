import { CognitoJwtVerifier } from 'aws-jwt-verify';
import type { ITokenValidator } from '../../ports';

export interface CognitoValidatorConfig {
  userPoolId: string;
  clientId: string;
}

export function createCognitoTokenValidator(
  config: CognitoValidatorConfig,
): ITokenValidator {
  const verifier = CognitoJwtVerifier.create({
    userPoolId: config.userPoolId,
    tokenUse: 'access',
    clientId: config.clientId,
  });

  return {
    async validate(token: string) {
      const payload = await verifier.verify(token);
      const sub = payload.sub;
      if (!sub) {
        throw new Error('Token missing sub claim');
      }
      const groups = (payload['cognito:groups'] as string[] | undefined) ?? [];
      const attributes: Record<string, unknown> = {};
      if (groups.length) attributes.groups = groups;
      return {
        userId: sub,
        roles: groups,
        attributes,
      };
    },
  };
}
