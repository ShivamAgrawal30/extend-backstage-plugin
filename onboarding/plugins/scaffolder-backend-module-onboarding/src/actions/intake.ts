import { createTemplateAction } from '@backstage/plugin-scaffolder-node';

export function createIntakeAction() {
  return createTemplateAction({
    id: 'acme:intake',
    description: 'Initial intake step',
    schema: {
      input: {
        myParameter: z => z.string(),
      },
    },
    async handler(ctx) {
      ctx.logger.info(`[Intake Step] Status: pending`);
      await new Promise(res => setTimeout(res, 1000));
      ctx.logger.info(`[Intake Step] Status: in-progress`);
      await new Promise(res => setTimeout(res, 1000));
      ctx.logger.info(`[Intake Step] Status: succeeded`);
    },
  });
}