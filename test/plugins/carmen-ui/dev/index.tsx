import { createDevApp } from '@backstage/dev-utils';
import { carmenUiPlugin, CarmenUiPage } from '../src/plugin';

createDevApp()
  .registerPlugin(carmenUiPlugin)
  .addPage({
    element: <CarmenUiPage />,
    title: 'Root Page',
    path: '/carmen-ui',
  })
  .render();
