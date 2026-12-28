import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';

import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideRouter([])]
    });
    service = TestBed.inject(AuthService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('keeps Careers and Exam Monitoring visible in the admin menu', () => {
    service.setAuthData({
      token: 'token',
      user: { id: 'admin', fullName: 'Admin', email: 'admin@example.com', role: 'admin' },
      menuItems: [
        { name: 'Live Exam Monitoring', path: '/exam-monitoring', icon: 'videocam' },
        {
          name: 'Website Page Manage',
          path: '',
          icon: 'language',
          children: [{ name: 'Careers', path: '/careers', icon: 'work' }]
        }
      ]
    });

    const menuItems = service.menuItems();
    expect(menuItems.some(item => item.path === '/exam-monitoring')).toBeTrue();
    expect(menuItems.some(item => item.children?.some(child => child.path === '/careers'))).toBeTrue();
  });
});
