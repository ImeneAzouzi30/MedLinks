import { Routes } from '@angular/router';
import { MedZone } from './med-zone';
import { AdminDetail } from './admin/detail';
import { AdminMedicines } from './admin/medicines';
import { UserCatalog } from './user/catalog';
import { UserDetail } from './user/detail';

export const routesMedicamentsClient: Routes = [
  { path: '', component: MedZone, children: [
    { path: '', title: 'Médicaments | MedLinks', component: UserCatalog },
    { path: ':id', title: 'Médicament | MedLinks', component: UserDetail },
  ] },
];

export const routesMedicamentsAdmin: Routes = [
  { path: '', component: MedZone, children: [
    { path: '', title: 'Médicaments | MedLinks', component: AdminMedicines },
    { path: ':id', title: 'Médicament | MedLinks', component: AdminDetail },
  ] },
];
