import {
  createPlugin,
  createRoutableExtension,
} from '@backstage/core-plugin-api';

import { rootRouteRef, historyRouteRef, formRouteRef  } from './routes';

// export const carmenUiPlugin = createPlugin({
//   id: 'carmen-ui',
//   routes: {
//     root: rootRouteRef,
//     history: historyRouteRef,
//     form: formRouteRef,
//   },
// });

export const carmenUiPlugin = createPlugin({
  id: 'onelab-onboarding',
  routes: {
    root: rootRouteRef,
    history: historyRouteRef,
    form: formRouteRef,
  },
});

export const CarmenUiFormPage = carmenUiPlugin.provide(
  createRoutableExtension({
    name: 'CarmenUiFormPage',
    component: () =>
      import('./components/FlowForm').then(m => m.FlowForm),
    mountPoint: formRouteRef,
  }),
);

export const CarmenUiPage = carmenUiPlugin.provide(
  createRoutableExtension({
    name: 'CarmenUiPage',
    component: () =>
      import('./components/ExampleComponent').then(m => m.ExampleComponent),
    mountPoint: rootRouteRef,
  }),
);

export const CarmenUiHistoryPage = carmenUiPlugin.provide(
  createRoutableExtension({
    name: 'CarmenUiHistoryPage',
    component: () =>
      import('./components/FlowHistoryViewer').then(m => m.FlowHistoryViewer),
    mountPoint: historyRouteRef,
  }),
);
