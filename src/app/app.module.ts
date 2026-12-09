import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { HttpClientModule } from '@angular/common/http';
import { BeachMenuComponent } from './beach-menu/beach-menu.component';
import { AdSenseComponent } from './adsense/adsense.component';
import { LoginPageComponent } from './login-page/login-page.component';
import { AdminProductControlComponent } from './admin-product-control/admin-product-control.component';
import { MenuCreateComponent } from './menu-create/menu-create.component';
import { MenuDeleteComponent } from './menu-delete/menu-delete.component';
import { AdminOrdersComponent } from './admin-orders/admin-orders.component';
import { MenuEditComponent } from './menu-edit/menu-edit.component';
import { OrderTrackingComponent } from './order-tracking/order-tracking.component';
import { AdminStaffComponent } from './admin-staff/admin-staff.component';

@NgModule({
  declarations: [
    AppComponent,
    BeachMenuComponent,
    AdSenseComponent,
    LoginPageComponent,
    AdminProductControlComponent,
    MenuCreateComponent,
    MenuDeleteComponent,
    AdminOrdersComponent,
    OrderTrackingComponent,
    AdminStaffComponent
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    FormsModule,
    ReactiveFormsModule,
    HttpClientModule
  ],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule { }
