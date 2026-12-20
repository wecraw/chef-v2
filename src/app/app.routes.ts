import { Routes } from '@angular/router';
import { HomeComponent } from './pages/home/home.component';

export const routes: Routes = [
  { path: '', component: HomeComponent, title: 'C.H.E.F.' },
  {
    path: 'past-shows',
    title: 'Past Shows | C.H.E.F.',
    loadComponent: () =>
      import('./pages/past-shows/past-shows.component').then((m) => m.PastShowsComponent),
  },
  { path: '**', redirectTo: '' },
];
