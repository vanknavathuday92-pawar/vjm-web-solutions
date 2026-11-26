import { Routes } from '@angular/router';

import { Home } from './home/home';
import { Register } from './register/register';
import { Admin } from './admin/admin';

export const routes: Routes = [
  {
    path: '',
    component: Home
  },
  {
    path: 'register',
    component: Register
  },
  {
    path: 'admin',
    component: Admin
  },
  {
    path: '**',
    redirectTo: ''
  }
];