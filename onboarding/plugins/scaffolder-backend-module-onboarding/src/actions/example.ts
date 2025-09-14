// import { createTemplateAction } from '@backstage/plugin-scaffolder-node';

// /**
//  * Creates an `acme:example` Scaffolder action.
//  *
//  * @remarks
//  *
//  * See {@link https://example.com} for more information.
//  *
//  * @public
//  */
// export function createExampleAction() {
//   // For more information on how to define custom actions, see
//   //   https://backstage.io/docs/features/software-templates/writing-custom-actions
//   return createTemplateAction({
//     id: 'acme:example',
//     description: 'Runs an example action',
//     schema: {
//       input: {
//         myParameter: z =>
//           z.string({
//             description:
//               "This is an example parameter, don't set it to foo",
//           }),
//       },
//     },
//     async handler(ctx) {
//       // ctx.logger.info(
//       //   `Running example template with parameters: ${ctx.input.myParameter}`,
//       // );

//       // if (ctx.input.myParameter === 'foo') {
//       //   throw new Error(`myParameter cannot be 'foo'`);
//       // }

//       // await new Promise(resolve => setTimeout(resolve, 1000));
//       ctx.logger.info(`Received input: ${ctx.input.myParameter}`);

//       const response = await fetch('https://dog.ceo/api/breeds/image/random');
//       const data = await response.json();

//       ctx.logger.info(`Fetched dog image: ${data.message}`);
//       ctx.output('dogImageUrl', data.message);

//     },
//   });
// }

import { createTemplateAction } from '@backstage/plugin-scaffolder-node';
import fetch from 'node-fetch';

export function createExampleAction() {
  return createTemplateAction({
    id: 'acme:orchestrate',
    description: 'Triggers API1 (approval), polls status, and calls API2 (provisioning) if successful',
    schema: {
      input: {
        myParameter: z => z.string({ description: 'Trigger value for the flow' }),
      },
    },
    async handler(ctx) {
      ctx.logger.info(`🚀 Flow started with input: ${ctx.input.myParameter}`);

      // 🟢 Step 1: Approval Phase (API1)
      ctx.logger.info(`[Approval Step] Status: pending`);
      const approvalRes = await fetch('https://api.restful-api.dev/objects', {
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
      const approvalData = await approvalRes.json();
      const jobId = approvalData.id;
      ctx.logger.info(`[Approval Step] Job created with ID: ${jobId}`);

      // 🔄 Polling for approval status
      let status = 'pending';
      let attempts = 0;
      ctx.logger.info(`[Approval Step] Status: polling`);
      while (status !== 'succeeded' && status !== 'failed' && attempts < 6) {
        await new Promise(res => setTimeout(res, 3000));
        const statusRes = await fetch(`https://api.restful-api.dev/objects/${jobId}`);
        const statusData = await statusRes.json();
        status = statusData.data?.status || 'pending';
        ctx.logger.info(`[Approval Step] Poll #${attempts + 1}: status = ${status}`);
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
          ctx.logger.info(`[Approval Step] Status manually updated to 'succeeded'`);
        }
      }

      if (status === 'failed') {
        ctx.logger.error(`[Approval Step] Status: failed`);
        throw new Error(`Approval job ${jobId} failed`);
      }

      if (status !== 'succeeded') {
        ctx.logger.error(`[Approval Step] Status: timeout`);
        throw new Error(`Approval job ${jobId} did not complete after ${attempts} attempts`);
      }

      ctx.logger.info(`[Approval Step] Status: succeeded`);

      // 🟣 Step 2: Provisioning Phase (API2)
      ctx.logger.info(`[Provisioning Step] Status: pending`);
      const provisionRes = await fetch('https://api.restful-api.dev/objects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Provisioning Job',
          data: {
            jobId,
            result: 'completed',
            finalizedAt: new Date().toISOString(),
          },
        }),
      });

      ctx.logger.info(`[Provisioning Step] Status: in-progress`);
      const provisionData = await provisionRes.json();
      ctx.logger.info(`[Provisioning Step] Status: succeeded`);
      ctx.logger.info(`[Provisioning Step] Response: ${JSON.stringify(provisionData)}`);

      // 📤 Final Output
      ctx.output('finalResult', {
        jobId,
        approvalStatus: status,
        provisionResponse: provisionData,
      });
    },
  });
}