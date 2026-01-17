import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-login-selection',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './login-selection.component.html',
  styleUrls: ['./login-selection.component.css']
})
export class LoginSelectionComponent {
  constructor(private router: Router) {}

  navigateToLogin(role: string): void {
    this.router.navigate([`/login/${role}`]);
  }
}
