import { Routes } from '@angular/router';
import { MachineList } from './machines/components/machine-list/machine-list';
import { MachinePlay } from './machines/components/machine-play/machine-play';
import { HistoryPage } from './history/components/history-page/history-page';
import { StatsPage } from './stats/components/stats-page/stats-page';
import { SettingsPage } from './settings/components/settings-page/settings-page';
import { NotFound } from './shared/components/not-found/not-found';

export const routes: Routes = [
  { path: '', redirectTo: 'machines', pathMatch: 'full' },
  { path: 'machines', component: MachineList, title: 'Slot Machines' },
  { path: 'machine/:id', component: MachinePlay, title: 'Play' },
  { path: 'history', component: HistoryPage, title: 'History' },
  { path: 'stats', component: StatsPage, title: 'Statistics' },
  { path: 'settings', component: SettingsPage, title: 'Settings' },
  { path: '**', component: NotFound, title: 'Page Not Found' },
];
