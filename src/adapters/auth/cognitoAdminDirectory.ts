import {
  CognitoIdentityProviderClient,
  ListUsersCommand,
  AdminListGroupsForUserCommand,
  AdminAddUserToGroupCommand,
  AdminRemoveUserFromGroupCommand,
} from '@aws-sdk/client-cognito-identity-provider';
import type { IAdminUserDirectory } from '../../ports';

export interface CognitoAdminConfig {
  userPoolId: string;
  region: string;
}

export function createCognitoAdminDirectory(config: CognitoAdminConfig): IAdminUserDirectory {
  const client = new CognitoIdentityProviderClient({ region: config.region });

  return {
    async listUsers() {
      const users: { userId: string; username?: string; groups: string[] }[] = [];
      let paginationToken: string | undefined;
      do {
        const list = await client.send(
          new ListUsersCommand({
            UserPoolId: config.userPoolId,
            PaginationToken: paginationToken,
          }),
        );
        for (const u of list.Users ?? []) {
          const username = u.Username ?? '';
          const sub = u.Attributes?.find((a) => a.Name === 'sub')?.Value;
          const userId = username || sub || '';
          const groupsRes = await client.send(
            new AdminListGroupsForUserCommand({
              UserPoolId: config.userPoolId,
              Username: username,
            }),
          );
          const groups = (groupsRes.Groups ?? []).map((g) => g.GroupName ?? '').filter(Boolean);
          users.push({ userId: username, username, groups });
        }
        paginationToken = list.PaginationToken ?? undefined;
      } while (paginationToken);
      return users;
    },

    async addUserToGroup(userId: string, groupName: string) {
      await client.send(
        new AdminAddUserToGroupCommand({
          UserPoolId: config.userPoolId,
          Username: userId,
          GroupName: groupName,
        }),
      );
    },

    async removeUserFromGroup(userId: string, groupName: string) {
      await client.send(
        new AdminRemoveUserFromGroupCommand({
          UserPoolId: config.userPoolId,
          Username: userId,
          GroupName: groupName,
        }),
      );
    },
  };
}
