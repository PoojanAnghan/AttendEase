import { inject } from '@angular/core';
import { Router, ActivatedRouteSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const roleGuard = (route: ActivatedRouteSnapshot) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const requiredRole = route.data['role'];
  const user = authService.getCurrentUser();

  if (user && user.role === requiredRole) {
    return true;
  }

  // Allow institute_owner to access admin routes
  if (user && user.role === 'institute_owner' && requiredRole === 'admin') {
    return true;
  }

  // Redirect to appropriate dashboard based on user role
  if (user) {
    const roleRouteMap: Record<string, string> = {
      superadmin: '/superadmin/dashboard',
      institute_owner: '/admin/dashboard',
      admin: '/admin/dashboard',
      teacher: '/teacher/dashboard',
      student: '/student/dashboard',
    };
    const redirectPath = roleRouteMap[user.role] || '/auth/login';
    router.navigate([redirectPath]);
  } else {
    router.navigate(['/']);
  }

  return false;
};
