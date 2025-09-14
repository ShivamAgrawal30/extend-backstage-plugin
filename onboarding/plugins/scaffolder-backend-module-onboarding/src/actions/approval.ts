import { createTemplateAction } from '@backstage/plugin-scaffolder-node';
import fetch from 'node-fetch';

export function createApprovalAction() {
  return createTemplateAction({
    id: 'acme:approval',
    description: 'Triggers approval API and polls for status',
    schema: {
      input: {
        myParameter: z => z.string(),
      },
    },
    async handler(ctx) {
      ctx.logger.info(`[Approval Step] Status: pending`);

      const res = await fetch('https://api.restful-api.dev/objects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Approval Job',
          data: {
            status: 'pending',
            input: ctx.input.myParameter,
            createdAt: new Date().toISOString(),
          },
        }),
      });

      ctx.logger.info(`[Approval Step] Status: in-progress`);
      const data = await res.json();
      const jobId = data.id;

      let status = 'pending';
      let attempts = 0;

      while (status !== 'succeeded' && status !== 'failed' && attempts < 6) {
        await new Promise(res => setTimeout(res, 3000));
        const pollRes = await fetch(`https://api.restful-api.dev/objects/${jobId}`);
        const pollData = await pollRes.json();
        status = pollData.data?.status || 'pending';
        attempts++;

        if (attempts === 3) {
          await fetch(`https://api.restful-api.dev/objects/${jobId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: 'Approval Job',
              data: {
                status: 'succeeded',
                input: ctx.input.myParameter,
                updatedAt: new Date().toISOString(),
              },
            }),
          });
        }
      }

      if (status !== 'succeeded') {
        ctx.logger.error(`[Approval Step] Status: failed`);
        ctx.logger.info(`Approval job ${jobId} failed`);
        // throw new Error(`Approval job ${jobId} failed`);
        throw { name: 'ApprovalError', message: `Approval job ${jobId} failed` };
      }

      ctx.logger.info(`[Approval Step] Status: succeeded`);
      ctx.output('jobId', jobId);
    },
  });
}