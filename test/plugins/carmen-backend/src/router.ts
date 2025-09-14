import { HttpAuthService } from '@backstage/backend-plugin-api';
import { InputError } from '@backstage/errors';
import { z } from 'zod';
import express from 'express';
import Router from 'express-promise-router';
import { TodoListService } from './services/TodoListService/types';
import { Knex } from 'knex';
import { v4 as uuidv4 } from 'uuid';


export async function createRouter({
  httpAuth,
  todoListService,
  db
}: {
  httpAuth: HttpAuthService;
  todoListService: TodoListService;
  db: Knex;
}): Promise<express.Router> {
  const router = Router();
  router.use(express.json());

  // TEMPLATE NOTE:
  // Zod is a powerful library for data validation and recommended in particular
  // for user-defined schemas. In this case we use it for input validation too.
  //
  // If you want to define a schema for your API we recommend using Backstage's
  // OpenAPI tooling: https://backstage.io/docs/next/openapi/01-getting-started
  const todoSchema = z.object({
    title: z.string(),
    entityRef: z.string().optional(),
  });

  router.post('/todos', async (req, res) => {
    const parsed = todoSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new InputError(parsed.error.toString());
    }

    const result = await todoListService.createTodo(parsed.data, {
      credentials: await httpAuth.credentials(req, { allow: ['user'] }),
    });

    res.status(201).json(result);
  });

  router.get('/todos', async (_req, res) => {
    res.json(await todoListService.listTodos());
  });

  router.get('/todos/:id', async (req, res) => {
    res.json(await todoListService.getTodo({ id: req.params.id }));
  });

  let simulatedStatus = 'pending';

  router.get('/request-approval', (_, res) => {
    simulatedStatus = 'pending';
    // setTimeout(() => {
    //   simulatedStatus = Math.random() > 0.5 ? 'succeeded' : 'failed';
    // }, 3000); // resolve after 3s
    setTimeout(() => {
      simulatedStatus = 'succeeded';
    }, 3000);
    res.status(202).json({ statusUrl: 'http://localhost:7007/api/onelab-onboarding/request-approval-status' });
  });

  router.get('/request-approval-status', (_, res) => {
    res.json({ status: simulatedStatus });
  });

  router.get('/infra-provisioning', (_, response) => {
    response.json({ status: 'ok' });
  });

  router.get('/summary', async (_req, res) => {
    try {
      const healthRes = await fetch('http://localhost:7007/api/onelab-onboarding/request-approval');
      if (!healthRes.ok) {
        return res.status(500).json({ error: 'Request Approval failed' });
      }

      const healthData = await healthRes.json();

      const api2Res = await fetch('http://localhost:7007/api/onelab-onboarding/infra-provisioning');
      if (!api2Res.ok) {
        return res.status(500).json({ error: 'Infra-provisioning failed' });
      }

      const api2Data = await api2Res.json();

      res.json({
        health: healthData,
        api2: api2Data,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unexpected error occurred';
      res.status(500).json({ error: message });
    }
  });

  const wait = async (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  router.post('/start-flow', async (_req, res) => {
    const runId = uuidv4();
    const { department, businessUnit, dataServices } = _req.body;
    try {
      await db('flow_runs').insert({
        run_id: runId,
        step: 'form-submission',
        status: 'received',
        metadata: JSON.stringify({ department, businessUnit, dataServices }),
      });

      // Step 1: Health Check
      await db('flow_runs').insert({ run_id: runId, step: 'request-approval', status: 'pending' });
      await wait(3000);

      await db('flow_runs').insert({ run_id: runId, step: 'request-approval', status: 'in-progress' });
      await wait(3000);

      const healthRes = await fetch('http://localhost:7007/api/onelab-onboarding/request-approval');
      if (healthRes.status !== 202) {
        await db('flow_runs').insert({ run_id: runId, step: 'request-approval', status: 'failed' });
        return res.status(500).json({ error: 'Health initiation failed' });
      }

      const { statusUrl } = await healthRes.json();

      let status = 'pending';
      let attempts = 0;
      while (status === 'pending' && attempts < 10) {
        await wait(3000);
        const statusRes = await fetch(statusUrl);
        const statusData = await statusRes.json();
        status = statusData.status;

        if (status !== 'pending') {
          await db('flow_runs').insert({ run_id: runId, step: 'request-approval', status });
        }

        attempts++;
      }

      if (status !== 'succeeded') {
        await db('flow_runs').insert({ run_id: runId, step: 'request-approval', status: 'failed' });
        return res.status(500).json({ error: 'Request Approval failed' });
      }

      // Step 2: API2 Call
      await db('flow_runs').insert({ run_id: runId, step: 'infra-provisioning', status: 'pending' });
      await wait(3000);

      await db('flow_runs').insert({ run_id: runId, step: 'infra-provisioning', status: 'in-progress' });

      await wait(3000); // simulate delay

      const api2Res = await fetch('http://localhost:7007/api/onelab-onboarding/infra-provisioning');
      const api2Data = await api2Res.json();

      await db('flow_runs').insert({ run_id: runId, step: 'infra-provisioning', status: 'succeeded' });

      res.json({ runId, message: 'Flow completed', api2: api2Data });
    } catch (err) {
      await db('flow_runs').insert({ run_id: runId, step: 'request-approval', status: 'failed' });
      await db('flow_runs').insert({ run_id: runId, step: 'infra-provisioning', status: 'failed' });
      const message = err instanceof Error ? err.message : 'Unexpected error';
      res.status(500).json({ error: message });
    }
  });

  // Poll status for a specific step
  router.get('/status/:step', async (req, res) => {
    const { step } = req.params;
    const latest = await db('flow_runs')
      .where({ step })
      .orderBy('updated_at', 'desc')
      .first();

    if (!latest) {
      return res.status(404).json({ error: 'No status found for step' });
    }

    res.json({ step: latest.step, status: latest.status });
  });

  router.get('/poll-status', async (_req, res) => {
    const latest = await db('health_checks')
      .orderBy('checked_at', 'desc')
      .first();

    if (!latest) {
      return res.status(404).json({ error: 'No status found' });
    }

    res.json({ health: latest });
  });

  router.get('/debug-health-checks', async (_req, res) => {
    try {
      const rows = await db('health_checks').select('*');
      res.json({ rows });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unexpected error';
      res.status(500).json({ error: message });
    }
  });

  router.get('/flow-history/:runId', async (req, res) => {
    const { runId } = req.params;

    try {
      const rows = await db('flow_runs')
        .where({ run_id: runId })
        .orderBy('updated_at', 'asc');

      if (rows.length === 0) {
        return res.status(404).json({ error: 'No flow found for this runId' });
      }

      const parsedRows = rows.map(row => ({
        ...row,
        metadata: row.metadata ? JSON.parse(row.metadata) : null,
      }));

      res.json({ runId, steps: parsedRows });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unexpected error';
      res.status(500).json({ error: message });
    }
  });

  router.get('/onboarding-flow-debug', async (_req, res) => {
    try {
      const rows = await db('flow_runs').select('*');
      res.json({ rows });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unexpected error';
      res.status(500).json({ error: message });
    }
  });



  return router;
}
