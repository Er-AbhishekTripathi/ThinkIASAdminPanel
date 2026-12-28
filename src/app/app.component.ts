import { LanguageToggleComponent } from './shared/i18n/language-toggle.component';
import { TranslatePipe } from './shared/i18n/translate.pipe';
import { Component, inject, signal, computed, ViewChild, OnInit, OnDestroy, HostListener, ElementRef } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet, NavigationEnd } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatSidenavModule, MatSidenav } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatBadgeModule } from '@angular/material/badge';
import { filter, Subscription } from 'rxjs';
import { AuthService } from './shared/services/auth.service';
import { NotificationService, AdminNotification } from './shared/services/notification.service';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { MenuItem } from './core/models/user.model';

// Define user interface locally
interface User {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  type: string;
  createdAt: string;
  updatedAt: string;
  __v: number;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [LanguageToggleComponent, TranslatePipe, 
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatToolbarModule,
    MatButtonModule,
    MatSidenavModule,
    MatListModule,
    MatIconModule,
    MatTooltipModule,
    MatBadgeModule
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent implements OnInit, OnDestroy {
  title = 'ThinkCivil IAS';
  authService = inject(AuthService);
  router = inject(Router);
  breakpointObserver = inject(BreakpointObserver);
  notificationService = inject(NotificationService);
  
  @ViewChild('sidenav') sidenav!: MatSidenav;
  @ViewChild('profileContainer') profileContainer!: ElementRef;
  @ViewChild('notificationContainer') notificationContainer!: ElementRef;
  
  currentRoute = signal('');
  isMobile = signal(false);
  sidenavOpen = signal(true);
  showProfileDropdown = signal(false);
  showNotifications = signal(false);
  markingNotificationsRead = signal(false);
  notificationActionMessage = signal('');
  private expandedMenus = signal<string[]>(['Website Page Manage']);
  
  private breakpointSubscription!: Subscription;

  constructor() {
    // Track current route
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: NavigationEnd) => {
      this.currentRoute.set(event.url);
      this.syncExpandedMenusForRoute(event.urlAfterRedirects || event.url);
      if (this.authService.isLoggedIn()) {
        this.notificationService.startPolling();
        if (!this.notificationService.notifications().length) this.notificationService.load();
      }
      // Close sidenav on mobile after navigation
      if (this.isMobile()) {
        this.closeSidenav();
      }
      // Close profile dropdown on route change
      // this.closeProfileDropdown();
    });
  }

  ngOnInit() {
    this.syncExpandedMenusForRoute(this.router.url);
    if (this.authService.isLoggedIn()) {
      this.notificationService.load();
      this.notificationService.startPolling();
      this.authService.refreshUser().subscribe({ error: error => console.error('Unable to refresh navigation:', error) });
    }
    // Watch for screen size changes
    this.breakpointSubscription = this.breakpointObserver
      .observe([
        Breakpoints.Handset,
        '(max-width: 768px)'
      ])
      .subscribe(result => {
        const isMobileNow = result.matches;
        this.isMobile.set(isMobileNow);
        
        // Adjust sidenav state based on screen size
        if (isMobileNow) {
          this.closeSidenav();
        } else {
          this.sidenavOpen.set(true);
          if (this.sidenav) {
            this.sidenav.open();
          }
        }
        
        // Close profile dropdown on screen size change
        // this.closeProfileDropdown();
      });
  }

  ngOnDestroy() {
    this.notificationService.stopPolling();
    if (this.breakpointSubscription) {
      this.breakpointSubscription.unsubscribe();
    }
  }

  toggleNotifications() { this.showNotifications.update(value => !value); }

  markAllNotificationsRead() {
    if (!this.notificationService.unread() || this.markingNotificationsRead()) return;
    this.markingNotificationsRead.set(true);
    this.notificationActionMessage.set('');
    this.notificationService.markAllRead().subscribe({
      next: () => this.notificationActionMessage.set('All notifications marked as read.'),
      error: error => {
        console.error('Could not mark all notifications as read:', error);
        this.notificationActionMessage.set('Could not mark notifications as read. Please try again.');
        this.markingNotificationsRead.set(false);
      },
      complete: () => this.markingNotificationsRead.set(false)
    });
  }

  openNotification(item: AdminNotification) {
    this.notificationService.markRead(item);
    this.showNotifications.set(false);
    if (item.link) this.router.navigateByUrl(item.link).catch(error => console.error('Unable to open notification link:', error));
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    if (this.showNotifications() && this.notificationContainer &&
      !this.notificationContainer.nativeElement.contains(event.target)) {
      this.showNotifications.set(false);
    }
  }

  // @HostListener('document:click', ['$event'])
  // onDocumentClick(event: MouseEvent): void {
  //   // Close dropdown if clicked outside
  //   if (this.showProfileDropdown() && 
  //       this.profileContainer && 
  //       !this.profileContainer.nativeElement.contains(event.target)) {
  //     // this.closeProfileDropdown();
  //   }
  // }

  // Get user data directly from localStorage
  getCurrentUser(): User | null {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      try {
        return JSON.parse(userStr);
      } catch (e) {
        console.error('Error parsing user data:', e);
        return null;
      }
    }
    return null;
  }

  // Get user initials for avatar
  getUserInitials(): string {
    const user = this.getCurrentUser();
    if (!user?.fullName) return 'U';
    
    const names = user.fullName.split(' ');
    if (names.length > 1) {
      return (names[0][0] + names[names.length - 1][0]).toUpperCase();
    }
    return user.fullName[0].toUpperCase();
  }

  // Toggle profile dropdown
  toggleProfileDropdown(): void {
    this.showProfileDropdown.update(value => !value);
  }

  // Close profile dropdown
  // closeProfileDropdown(): void {
  //   this.showProfileDropdown.set(false);
  // }

  // Get sidenav mode based on screen size
  getSidenavMode(): 'over' | 'side' {
    return this.isMobile() ? 'over' : 'side';
  }

  // Check if sidenav should be open
  isSidenavOpen(): boolean {
    return this.sidenavOpen();
  }

  // Handle sidenav toggle
  onSidenavToggle(isOpen: boolean) {
    this.sidenavOpen.set(isOpen);
  }

  // Close sidenav
  closeSidenav() {
    this.sidenavOpen.set(false);
    if (this.sidenav) {
      this.sidenav.close();
    }
  }

  // Open sidenav
  openSidenav() {
    this.sidenavOpen.set(true);
    if (this.sidenav) {
      this.sidenav.open();
    }
  }

  // Toggle sidenav
  toggleSidenav() {
    if (this.isMobile()) {
      if (this.sidenavOpen()) {
        this.closeSidenav();
      } else {
        this.openSidenav();
      }
    } else {
      this.sidenavOpen.set(!this.sidenavOpen());
      if (this.sidenav) {
        this.sidenav.toggle();
      }
    }
  }

  // Close sidenav on mobile when clicking a link
  closeSidenavOnMobile() {
    if (this.isMobile()) {
      this.closeSidenav();
    }
  }

  toggleMenu(menuName: string, siblingMenuNames: string[] = []): void {
    this.expandedMenus.update(expandedMenus =>
      expandedMenus.includes(menuName)
        ? expandedMenus.filter(name => name !== menuName)
        : [...expandedMenus.filter(name => !siblingMenuNames.includes(name)), menuName]
    );
  }

  openQuestionBankSuite(menuName: string, siblings: MenuItem[], event: MouseEvent): void {
    const clickedExpandIcon = event.target instanceof Element && !!event.target.closest('.expand-icon');
    if (clickedExpandIcon && this.isMenuExpanded(menuName)) {
      this.toggleMenu(menuName, this.getSiblingMenuNames(siblings, menuName));
      return;
    }

    this.expandedMenus.update(expandedMenus => [
      ...expandedMenus.filter(name => !this.getSiblingMenuNames(siblings, menuName).includes(name)),
      menuName
    ]);
    this.router.navigateByUrl('/question-bank-suite', { onSameUrlNavigation: 'reload' })
      .catch(error => console.error('Unable to open Question Bank Suite dashboard:', error));
  }

  isMenuExpanded(menuName: string): boolean {
    return this.expandedMenus().includes(menuName);
  }

  private syncExpandedMenusForRoute(url: string): void {
    const path = url.split(/[?#]/)[0].replace(/\/+$/, '');
    if (!path.startsWith('/question-bank-suite')) return;

    const branch = path === '/question-bank-suite/prelims' || path.includes('/question-bank-suite/prelims/')
      ? 'Prelims'
      : path === '/question-bank-suite/mains' || path.includes('/question-bank-suite/mains/') ||
        path.includes('/question-bank-suite/mains-')
        ? 'Mains'
        : path.includes('/setup') || path.includes('/master') || path.includes('/tags')
          ? 'Setup'
          : '';
    if (!branch) return;

    const suiteItem = this.authService.menuItems().find(item =>
      item.path === '/question-bank-suite' || item.path === 'question-bank-suite'
    );
    const branchItem = suiteItem?.children?.find(item => {
      const name = item.name.trim().toLowerCase();
      return branch === 'Mains'
        ? name === 'mains' || name === 'mains section'
        : name === branch.toLowerCase();
    });
    const suiteName = suiteItem?.name || 'Question Bank Suite';
    const branchName = branchItem?.name || branch;
    const suiteGroups = [suiteName, 'Prelims', 'Mains', 'Mains Section', 'Setup'];
    this.expandedMenus.update(expandedMenus => [
      ...expandedMenus.filter(name => !suiteGroups.includes(name)),
      suiteName,
      branchName
    ]);
  }

  getSiblingMenuNames(items: MenuItem[], menuName: string): string[] {
    return items
      .map(item => item.name)
      .filter(name => name !== menuName);
  }

  // Computed property for route name
  currentRouteName = computed(() => {
    const route = this.currentRoute();
    if (route.includes('/take-test')) return 'Test Session';
    return 'Fullscreen Mode';
  });

  showAdminPageBanner(): boolean {
    const route = this.currentRoute().split(/[?#]/)[0].replace(/\/+$/, '') || '/';
    return route === '/dashboard';
  }

  isQuestionBankSuite(): boolean {
    return this.currentRoute().split('?')[0].split('/')[1] === 'question-bank-suite';
  }

  adminPageTitle(): string {
    const route = this.currentRoute().split('?')[0].split('/')[1] || 'dashboard';
    const titles: Record<string, string> = {
      dashboard: 'Admin Dashboard',
      notifications: 'Student Notifications',
      careers: 'Careers',
      'syllabus-master': 'Syllabus Master',
      'tag-master': 'Tag Management',
      'questions-master': 'Question Bank',
      'question-bank-suite': 'Question Bank Suite',
      'directory-master': 'Prelims Document Directory',
      'mains-directory-master': 'Mains Document Directory',
      'program-faqs': 'Program FAQs',
      'announcement-master': 'Announcement Management',
      testimonials: 'Testimonials',
      'support-features': 'Plan Benefits',
      'free-resource-admin': 'Free Resources',
      'simple-news-admin': 'News Management',
      'live-content-admin': 'Live Content',
      'students-list': 'Student Directory',
      'student-profile': 'Student Profile',
      'exam-monitoring': 'Exam Monitoring',
      'support-tickets': 'Support Tickets',
      'meeting-admin': 'Prelims Mentorship',
      'mains-meeting-admin': 'Mains Mentorship',
      'admin-mentorship': 'Mentorship Programs',
      'manage-exams': 'Manage Exams',
      'manage-plans': 'Manage Plans',
      'manage-program': 'Manage Programs',
      'manage-batches': 'Manage Batches',
      'manage-coupon': 'Coupon Management',
      'manage-tests': 'Test Management',
      'prelims-tests': 'Prelims Tests',
      'live-test': 'Live Tests',
      'demo-test-thinkcivil-ias': 'Demo Tests',
      'prelims-test-series': 'Prelims Test Series',
      'mains-test-series': 'Mains Test Series',
      'answer-writing': 'Daily Answer Writing',
      quizzes: 'Daily Quiz',
      'prelims-results': 'Prelims Results',
      'admin-results': 'Results Management',
      'study-module': 'Study Modules'
    };
    return titles[route] || 'Admin Workspace';
  }

  adminPageSubtitle(): string {
    const subtitles: Record<string, string> = {
      dashboard: 'A clear view of your learning platform operations.',
      notifications: 'Create and deliver timely updates to students.',
      careers: 'Create and manage opportunities for the ThinkCivil IAS team.',
      'tag-master': 'Create, edit, and manage tags with category hierarchy',
      'syllabus-master': 'Manage syllabus, topic explanations, and learning resources.',
      'students-list': 'Search, review, and manage your student community.',
      'program-faqs': 'Keep program questions and answers accurate and useful.',
      'announcement-master': 'Publish important updates across the student experience.',
      'manage-exams': 'Create examinations. Programs, plans and batches depend on these.',
      'manage-plans': 'Map plans to exams and their programs.',
      'manage-batches': 'Create batches under an exam and program.',
    };
    const route = this.currentRoute().split('?')[0].split('/')[1] || 'dashboard';
    return subtitles[route] || 'Manage your ThinkCivil IAS platform from one workspace.';
  }

  isEssayMenuItem(item: MenuItem): boolean {
    const name = item.name?.trim().toLowerCase() || '';
    const path = item.path || '';
    return name === 'essay' || name.includes('essay') || path.includes('/mains/essay');
  }

  essayMenuPath(item: MenuItem): string {
    return this.isEssayMenuItem(item) ? '/question-bank-suite/mains/essay/tests' : item.path;
  }

  isExpandableMenu(item: MenuItem): boolean {
    if (this.isEssayMenuItem(item)) {
      return false;
    }
    return !!item.children?.length;
  }

  getMenuIcon(item: MenuItem): string {
    if (item.icon) return item.icon;

    const value = `${item.name || ''} ${item.path || ''}`.toLowerCase();
    const iconMap: Array<[string[], string]> = [
      [['dashboard'], 'dashboard'],
      [['notification', 'announcement'], 'campaign'],
      [['career', 'job'], 'work'],
      [['student profile', 'students/'], 'person'],
      [['student', 'user'], 'groups'],
      [['syllabus'], 'menu_book'],
      [['directory'], 'folder_shared'],
      [['question'], 'quiz'],
      [['tag'], 'sell'],
      [['faq'], 'help_center'],
      [['testimonial'], 'format_quote'],
      [['support'], 'support_agent'],
      [['free resource', 'resource'], 'library_books'],
      [['simple news', 'news'], 'newspaper'],
      [['live content'], 'live_tv'],
      [['exam monitoring', 'monitoring'], 'monitor_heart'],
      [['meeting'], 'event'],
      [['mentorship'], 'diversity_3'],
      [['exam'], 'school'],
      [['plan'], 'payments'],
      [['coupon'], 'local_offer'],
      [['batch'], 'layers'],
      [['program'], 'school'],
      [['answer writing'], 'edit_note'],
      [['test series'], 'fact_check'],
      [['live test', 'live-test'], 'timer'],
      [['demo test', 'demo-test'], 'science'],
      [['test'], 'assignment'],
      [['quiz'], 'psychology'],
      [['result'], 'analytics'],
      [['study module'], 'auto_stories']
    ];
    const match = iconMap.find(([keywords]) => keywords.some(keyword => value.includes(keyword)));
    return match?.[1] || 'apps';
  }

  // Show header only for specific fullscreen routes
  showFullscreenHeader(): boolean {
    const route = this.currentRoute();
    return route.includes('/take-test');
  }

  logout() {
    // this.closeProfileDropdown();
    this.notificationService.stopPolling();
    this.notificationService.clear();
    this.authService.logout();
    // Exit fullscreen if active
    
  }
}
