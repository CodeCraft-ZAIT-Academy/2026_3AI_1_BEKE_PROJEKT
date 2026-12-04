import { Routes } from '@angular/router';
import { MachineList } from './machines/components/machine-list/machine-list';
import { MachinePlay } from './machines/components/machine-play/machine-play';
import { HistoryPage } from './history/components/history-page/history-page';
import { StatsPage } from './stats/components/stats-page/stats-page';
import { SettingsPage } from './settings/components/settings-page/settings-page';
import { NotFound } from './shared/components/not-found/not-found';

export const routes: Routes = [
  { path: '', redirectTo: 'automaty', pathMatch: 'full' },
  { path: 'automaty', component: MachineList, title: 'Automaty' },
  { path: 'automat/:id', component: MachinePlay, title: 'Hra' },
  { path: 'historia', component: HistoryPage, title: 'História' },
  { path: 'statistiky', component: StatsPage, title: 'Štatistiky' },
  { path: 'nastavenia', component: SettingsPage, title: 'Nastavenia' },
  { path: '**', component: NotFound, title: 'Stránka neexistuje' },
];
