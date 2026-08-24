import { Routes } from '@angular/router';
import { LoginComponent } from './login/login';
import { RegistracijaComponent } from './registracija/registracija';
import { AdminLoginComponent } from './admin-login/admin-login';
import { AdminComponent } from './admin/admin';
import { adminGuard } from './guards/admin.guard';
import { HomeComponent } from './home/home';
import { ProductDetailsComponent } from './product-details/product-details';
import { CartComponent } from './cart/cart';
import { InvoicesComponent } from './invoices/invoices';
import { PrinterComponent } from './printer/printer';
import { printerGuard } from './guards/printer.guard';
import { ProfileComponent } from './profile/profile';
import { authGuard } from './guards/auth.guard';
import { TendersComponent } from './tenders/tenders';
import { legalClientGuard } from './guards/legal-client.guard';
import { ForgotPasswordComponent } from './forgot-password/forgot-password';
import { ResetPasswordComponent } from './reset-password/reset-password';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'login', component: LoginComponent },
  { path: 'forgot-password', component: ForgotPasswordComponent },
  { path: 'reset-password', component: ResetPasswordComponent },
  { path: 'registracija', component: RegistracijaComponent },
  { path: 'admin-login', component: AdminLoginComponent },
  { path: 'admin', component: AdminComponent, canActivate: [adminGuard] },
  { path: 'home', component: HomeComponent },
  { path: 'product/:id', component: ProductDetailsComponent },
  { path: 'cart', component: CartComponent },
  { path: 'invoices', component: InvoicesComponent },
  { path: 'printer', component: PrinterComponent, canActivate: [printerGuard] },
  { path: 'profile', component: ProfileComponent, canActivate: [authGuard] },
  { path: 'tenders', component: TendersComponent, canActivate: [legalClientGuard] }
];
