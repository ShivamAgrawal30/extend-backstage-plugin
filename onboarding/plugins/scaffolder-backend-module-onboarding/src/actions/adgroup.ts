import { createTemplateAction } from '@backstage/plugin-scaffolder-node';

export function createAdGroupAction() {
  return createTemplateAction({
    id: 'acme:adgroup',
    description: 'Simulates AD group creation',
    schema: {
      input: {
        jobId: z => z.string(),
      },
    },
    async handler(ctx) {
      ctx.logger.info(`[AD Group Step] Status: pending`);
      await new Promise(res => setTimeout(res, 1000));
      ctx.logger.info(`[AD Group Step] Status: in-progress`);
      await new Promise(res => setTimeout(res, 1000));
      ctx.logger.info(`[AD Group Step] Status: succeeded`);
    },
  });
}