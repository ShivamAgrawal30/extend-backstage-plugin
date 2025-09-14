import { createBackendModule } from "@backstage/backend-plugin-api";
import { scaffolderActionsExtensionPoint } from '@backstage/plugin-scaffolder-node/alpha';
import { createExampleAction } from "./actions/example";
import { createIntakeAction } from './actions/intake';
import { createApprovalAction } from './actions/approval';
import { createAdGroupAction } from './actions/adgroup';
import { createProvisionAction } from './actions/provision';
import { createReviewAction } from './actions/review';

/**
 * A backend module that registers the action into the scaffolder
 */
export const scaffolderModule = createBackendModule({
  moduleId: 'example-action',
  pluginId: 'scaffolder',
  register({ registerInit }) {
    registerInit({
      deps: {
        scaffolderActions: scaffolderActionsExtensionPoint
      },
      async init({ scaffolderActions }) {
        scaffolderActions.addActions(createExampleAction(), createIntakeAction(),
          createApprovalAction(),
          createAdGroupAction(),
          createProvisionAction(),
          createReviewAction()

        );
      }
    });
  },
})
