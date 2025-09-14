// // import { createTemplateAction } from '@backstage/plugin-scaffolder-node';
// // import fetch from 'node-fetch';

// // export function createProvisionAction() {
// //   return createTemplateAction({
// //     id: 'acme:provision',
// //     description: 'Triggers provisioning API after approval',
// //     schema: {
// //       input: {
// //         jobId: z => z.string(),
// //       },
// //     },
// //     async handler(ctx) {
// //       ctx.logger.info(`[Provisioning Step] Status: pending`);

// //       const res = await fetch('https://api.restful-api.dev/objects', {
// //         method: 'POST',
// //         headers: { 'Content-Type': 'application/json' },
// //         body: JSON.stringify({
// //           name: 'Provisioning Job',
// //           data: {
// //             jobId: ctx.input.jobId,
// //             result: 'completed',
// //             finalizedAt: new Date().toISOString(),
// //           },
// //         }),
// //       });

// //       ctx.logger.info(`[Provisioning Step] Status: in-progress`);
// //       await res.json();
// //       ctx.logger.info(`[Provisioning Step] Status: succeeded`);
// //     },
// //   });
// // }

// import { createTemplateAction } from '@backstage/plugin-scaffolder-node';
// import fetch from 'node-fetch';

// export function createProvisionAction() {
//   return createTemplateAction({
//     id: 'acme:provision',
//     description: 'Triggers provisioning API and polls for status',
//     schema: {
//       input: {
//         jobId: z => z.string(),
//       },
//     },
//     async handler(ctx) {
//       ctx.logger.info(`[Provisioning Step] Status: pending`);

//       // Trigger provisioning job
//       const res = await fetch('https://api.restful-api.dev/objects', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           name: 'Provisioning Job',
//           data: {
//             jobId: ctx.input.jobId,
//             status: 'succeeded',
//             finalizedAt: new Date().toISOString(),
//           },
//         }),
//       });

//       const data = await res.json();
//       const provisionId = data.id;

//       ctx.logger.info(`[Provisioning Step] Status: in-progress`);

//       // Polling loop for up to 1 minute
//       let status = 'pending';
//       const maxAttempts = 5; // 20 × 3s = 60s
//       let attempts = 0;

//       while (status !== 'succeeded' && status !== 'failed' && attempts < maxAttempts) {
//         await new Promise(res => setTimeout(res, 3000)); // wait 3 seconds
//         const pollRes = await fetch(`https://api.restful-api.dev/objects/${provisionId}`);
//         const pollData = await pollRes.json();
//         status = pollData.data?.status || 'pending';
//         ctx.logger.info(`[Provisioning Step] Poll #${attempts + 1}: status = ${status}`);
//         attempts++;
//       }

//       if (status !== 'succeeded') {
//         ctx.logger.error(`[Provisioning Step] Status: failed`);
//         ctx.logger.info(`Provisioning job ${provisionId} failed or timed out`);
//         throw new Error(); // stops flow, shows clean error
//       }

//       ctx.logger.info(`[Provisioning Step] Status: succeeded`);
//       ctx.output('provisionResponse', { provisionId, status });
//     },
//   });
// }

import { createTemplateAction } from '@backstage/plugin-scaffolder-node';
import fetch from 'node-fetch';

export function createProvisionAction() {
  return createTemplateAction({
    id: 'acme:provision',
    description: 'Triggers provisioning job and updates status API',
    schema: {
      input: {
        jobId: z => z.string(),
      },
    },
    async handler(ctx) {
      ctx.logger.info(`[Provisioning Step] Status: pending`);

      // Step 1: Trigger the job
      const triggerRes = await fetch('https://api.restful-api.dev/objects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Provisioning Job',
          data: {
            jobId: ctx.input.jobId,
            status: 'pending',
            finalizedAt: new Date().toISOString(),
          },
        }),
      });

      const triggerData = await triggerRes.json();
      const provisionId = triggerData.id;

      ctx.logger.info(`[Provisioning Step] Job triggered with ID: ${provisionId}`);
      ctx.logger.info(`[Provisioning Step] Status: in-progress`);

      // Step 2: Poll status API
      let status = 'pending';
      const maxAttempts = 5;
      let attempts = 0;

      while (status !== 'succeeded' && status !== 'failed' && attempts < maxAttempts) {
        await new Promise(res => setTimeout(res, 3000));

        // Simulate status update after 5 attempts
        if (attempts === 2) {
          await fetch(`https://api.restful-api.dev/objects/${provisionId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: 'Provisioning Job',
              data: {
                jobId: ctx.input.jobId,
                status: 'succeeded',
                updatedAt: new Date().toISOString(),
              },
            }),
          });
        }

        const statusRes = await fetch(`https://api.restful-api.dev/objects/${provisionId}`);
        const statusData = await statusRes.json();
        status = statusData.data?.status || 'pending';

        ctx.logger.info(`[Provisioning Step] Poll #${attempts + 1}: status = ${status}`);
        attempts++;
      }

      if (status !== 'succeeded') {
        ctx.logger.error(`[Provisioning Step] Status: failed`);
        throw new Error(`Provisioning job ${provisionId} failed or timed out`);
      }

      ctx.logger.info(`[Provisioning Step] Status: succeeded`);
      ctx.output('provisionResponse', { provisionId, status });
    },
  });
}