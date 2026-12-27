import { Routes } from '@angular/router';
import { sessionGuard } from './core/session.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', loadComponent: () => import('./home/home').then((m) => m.Home) },
  {
    path: 'sala',
    canActivate: [sessionGuard],
    loadComponent: () => import('./room/room').then((m) => m.RoomPage),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./vote/vote').then((m) => m.Vote),
      },
      { path: 'listas', loadComponent: () => import('./lists/lists').then((m) => m.Lists) },
    ],
  },
  { path: '**', redirectTo: '' },
];
