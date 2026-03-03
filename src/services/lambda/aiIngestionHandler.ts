import type { Context, Callback } from 'aws-lambda';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import type { ILogger } from '../../ports';
import type { AuditEntry } from '../../core/domain/models';
import { toAiTrainingRecord } from '../../core/ai/schema';

export interface AiIngestionConfig {
  bucket: string;
  datasetId: string;
}

export interface AiIngestionDeps {
  logger: ILogger;
  config: AiIngestionConfig;
}

export function createAiIngestionHandler(
  deps: AiIngestionDeps,
) {
  const s3 = new S3Client({});

  return async (
    event: { Records: { body: string }[] },
    _context: Context,
    _cb: Callback,
  ): Promise<void> => {
    const records: string[] = [];
    for (const record of event.Records) {
      try {
        const audit = JSON.parse(record.body) as AuditEntry;
        const training = toAiTrainingRecord(audit, {
          datasetId: deps.config.datasetId,
        });
        records.push(JSON.stringify(training));
      } catch {
        deps.logger.warn('Failed to transform audit entry for AI dataset');
      }
    }
    if (records.length === 0) return;

    const key = `datasets/${deps.config.datasetId}/${Date.now()}.ndjson`;
    await s3.send(
      new PutObjectCommand({
        Bucket: deps.config.bucket,
        Key: key,
        Body: records.join('\n'),
        ContentType: 'application/x-ndjson',
        Metadata: {
          datasetId: deps.config.datasetId,
        },
      }),
    );
    deps.logger.info('AI training batch written', {
      datasetId: deps.config.datasetId,
      key,
      count: records.length,
    });
  };
}

