import {
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import { createRouter } from './router';
import { catalogServiceRef } from '@backstage/plugin-catalog-node';
import { createTodoListService } from './services/TodoListService';

/**
 * carmenPlugin backend plugin
 *
 * @public
 */
export const carmenPlugin = createBackendPlugin({
  pluginId: 'onelab-onboarding',
  register(env) {
    env.registerInit({
      deps: {
        logger: coreServices.logger,
        httpAuth: coreServices.httpAuth,
        httpRouter: coreServices.httpRouter,
        catalog: catalogServiceRef,
        database: coreServices.database,
      },
      async init({ logger, httpAuth, httpRouter, catalog, database }) {
        const todoListService = await createTodoListService({
          logger,
          catalog,
        });

        const db = await database.getClient();

        await db.schema.hasTable('health_checks').then(async exists => {
          if (!exists) {
            await db.schema.createTable('health_checks', table => {
              table.increments('id').primary();
              table.string('status');
              table.timestamp('checked_at').defaultTo(db.fn.now());
            });
            logger.info('Created health_checks table');
          }
        });

        await db.schema.hasTable('flow_runs').then(async exists => {
          if (!exists) {
            await db.schema.createTable('flow_runs', table => {
              table.increments('id').primary();
              table.string('run_id'); // unique per flow execution
              table.string('step'); // 'health-check' or 'api2-call'
              table.string('status'); // 'pending', 'in-progress', 'succeeded', 'failed'
              table.timestamp('updated_at').defaultTo(db.fn.now());
            });
            logger.info('Created flow_runs table');
          }
        });
        await db.schema.hasColumn('flow_runs', 'run_id').then(async exists => {
          if (!exists) {
            await db.schema.alterTable('flow_runs', table => {
              table.string('run_id');
            });
            logger.info('Added run_id column to flow_runs table');
          }
        });

        await db.schema.hasColumn('flow_runs', 'metadata').then(async exists => {
          if (!exists) {
            await db.schema.alterTable('flow_runs', table => {
              table.text('metadata'); // or .json() if using PostgreSQL
            });
            logger.info('Added metadata column to flow_runs table');
          }
        });


        httpRouter.use(
          await createRouter({
            httpAuth,
            todoListService,
            db
          }),
        );
        httpRouter.addAuthPolicy({ path: '/request-approval', allow: 'unauthenticated' });
        httpRouter.addAuthPolicy({ path: '/infra-provisioning', allow: 'unauthenticated' });
        httpRouter.addAuthPolicy({ path: '/summary', allow: 'unauthenticated' });
        httpRouter.addAuthPolicy({ path: '/poll-status', allow: 'unauthenticated' });
        httpRouter.addAuthPolicy({ path: '/run-checks', allow: 'unauthenticated' });
        httpRouter.addAuthPolicy({ path: '/debug-health-checks', allow: 'unauthenticated' });
        httpRouter.addAuthPolicy({ path: '/request-approval-status', allow: 'unauthenticated' });
        httpRouter.addAuthPolicy({ path: '/start-flow', allow: 'unauthenticated' });
        httpRouter.addAuthPolicy({ path: '/status/:step', allow: 'unauthenticated' });
        httpRouter.addAuthPolicy({ path: '/onboarding-flow-debug', allow: 'unauthenticated' });
        httpRouter.addAuthPolicy({ path: '/flow-history/:runId', allow: 'unauthenticated' });
        httpRouter.addAuthPolicy({ path: '/status/:runId/:step', allow: 'unauthenticated' });
        httpRouter.addAuthPolicy({ path: '/flow-history/:runId', allow: 'unauthenticated' });
      },
    });
  },
});
