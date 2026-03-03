import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import type { IRuleSetStore } from '../../ports';
import type { RuleSet } from '../../core/domain/models';

export interface S3RuleSetConfig {
  bucket: string;
  currentKey: string;
  basePrefix?: string;
}

async function readObjectAsString(
  client: S3Client,
  bucket: string,
  key: string,
): Promise<string> {
  const res = await client.send(
    new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    }),
  );
  const body = await res.Body?.transformToString();
  if (!body) {
    throw new Error(`Empty S3 object at ${bucket}/${key}`);
  }
  return body;
}

export function createS3RuleSetStore(config: S3RuleSetConfig): IRuleSetStore {
  const client = new S3Client({});

  return {
    async getCurrentRuleSet(): Promise<RuleSet> {
      const json = await readObjectAsString(
        client,
        config.bucket,
        config.currentKey,
      );
      const parsed = JSON.parse(json) as {
        id: string;
        version: string;
        payload: unknown;
      };
      return {
        id: parsed.id,
        version: parsed.version,
        payload: parsed.payload,
      };
    },

    async getRuleSetById(
      id: string,
      version: string,
    ): Promise<RuleSet | null> {
      const key =
        config.basePrefix != null
          ? `${config.basePrefix}/${id}/${version}.json`
          : `${id}/${version}.json`;
      try {
        const json = await readObjectAsString(client, config.bucket, key);
        const parsed = JSON.parse(json) as {
          id: string;
          version: string;
          payload: unknown;
        };
        return {
          id: parsed.id,
          version: parsed.version,
          payload: parsed.payload,
        };
      } catch {
        return null;
      }
    },
  };
}

