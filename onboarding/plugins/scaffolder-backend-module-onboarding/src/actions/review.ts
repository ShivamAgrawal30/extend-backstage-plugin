import { createTemplateAction } from '@backstage/plugin-scaffolder-node';

export function createReviewAction() {
  return createTemplateAction({
    id: 'acme:review',
    description: 'Final review step',
    schema: {
      input: {
        jobId: z => z.string(),
      },
    },
    async handler(ctx) {
      ctx.logger.info(`[Review Step] Status: pending`);
      await new Promise(res => setTimeout(res, 1000));
      ctx.logger.info(`[Review Step] Status: in-progress`);
      await new Promise(res => setTimeout(res, 1000));
      ctx.logger.info(`[Review Step] Status: succeeded`);
    },
  });
}