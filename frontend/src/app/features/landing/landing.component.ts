import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './landing.component.html',
  styleUrls: ['./landing.component.css']
})
export class LandingComponent {
  features = [
    {
      icon: 'bi-speedometer2',
      title: 'Real-time Tracking',
      description: 'Monitor student attendance in real-time with instant updates and notifications.'
    },
    {
      icon: 'bi-graph-up-arrow',
      title: 'Advanced Analytics',
      description: 'Gain insights into attendance trends with powerful reporting and visualization tools.'
    },
    {
      icon: 'bi-shield-check',
      title: 'Role-based Access',
      description: 'Secure access for SuperAdmins, Institute Owners, Admins, Teachers, and Students.'
    },
    {
      icon: 'bi-cloud-check',
      title: 'Multi-tenant Support',
      description: 'Efficiently manage multiple institutes from a single, centralized platform.'
    }
  ];

  constructor(private router: Router) {}

  navigateToLogin() {
    this.router.navigate(['/login']);
  }
}
