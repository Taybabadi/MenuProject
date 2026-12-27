import { Routes } from '@angular/router';
import { adminGuard, unsavedChangesGuard } from './core/admin.guard';
import { PublicMenuComponent } from './pages/public-menu/public-menu.component';
import { AdminLoginComponent } from './pages/admin/login/admin-login.component';
import { AdminLayoutComponent } from './pages/admin/layout/admin-layout.component';
import { AdminDashboardComponent } from './pages/admin/dashboard/admin-dashboard.component';
import { AdminCategoriesComponent } from './pages/admin/categories/admin-categories.component';
import { AdminItemsComponent } from './pages/admin/items/admin-items.component';
import { AdminItemFormComponent } from './pages/admin/items/admin-item-form.component';
import { AdminSettingsComponent } from './pages/admin/settings/admin-settings.component';
import { AdminSecurityComponent } from './pages/admin/security/admin-security.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'menu' },
  { path: 'menu', component: PublicMenuComponent },
  { path: 'admin/login', component: AdminLoginComponent },
  {
    path: 'admin',
    component: AdminLayoutComponent,
    canActivate: [adminGuard],
    children: [
      { path: '', component: AdminDashboardComponent },
      { path: 'categories', component: AdminCategoriesComponent },
      { path: 'items', component: AdminItemsComponent },
      { path: 'items/new', component: AdminItemFormComponent, canDeactivate: [unsavedChangesGuard] },
      { path: 'items/:id/edit', component: AdminItemFormComponent, canDeactivate: [unsavedChangesGuard] },
      { path: 'settings', component: AdminSettingsComponent, canDeactivate: [unsavedChangesGuard] },
      { path: 'security', component: AdminSecurityComponent }
    ]
  },
  { path: '**', redirectTo: 'menu' }
];
