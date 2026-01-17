import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

console.log('Starting Angular application...');

bootstrapApplication(AppComponent, appConfig)
  .then(() => console.log('Angular application bootstrapped successfully'))
  .catch((err) => console.error('Bootstrap error:', err));
