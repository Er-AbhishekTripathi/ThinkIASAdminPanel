import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { PageNotFoundComponent } from './shared/components/page-not-found/page-not-found.component';
import { ResourcesViewComponent } from './shared/components/resources-view/resources-view.component';
import { QuizDetailsComponent } from './modules/admin/quizzes/quiz-details/quiz-details.component';
import { QuizzesComponent } from './modules/admin/quizzes/quizzes.component';
import { ManageCouponComponent } from './modules/admin/manage-coupon/manage-coupon.component';

export const routes: Routes = [
  {path:'program-faqs',loadComponent:()=>import('./modules/admin/program-faqs/program-faqs.component').then(m=>m.ProgramFaqsComponent),canActivate:[authGuard,roleGuard],data:{role:'admin'}},
  {path:'student-menu',loadComponent:()=>import('./modules/admin/student-menu/student-menu.component').then(m=>m.StudentMenuComponent),canActivate:[authGuard,roleGuard],data:{role:'admin'}},
  { path: 'students/:id', loadComponent: () => import('./modules/admin/student-profile/student-profile.component').then(m => m.StudentProfileComponent), canActivate: [authGuard, roleGuard], data: { role: 'admin' } },
  { path: 'careers', loadComponent: () => import('./modules/admin/careers/careers.component').then(m => m.CareersComponent), canActivate: [authGuard, roleGuard], data: { role: 'admin' } },
  { path: '', redirectTo: '/login', pathMatch: 'full' },
  { path: 'notifications', loadComponent: () => import('./modules/admin/notifications/notifications.component').then(m => m.NotificationsComponent), canActivate: [authGuard, roleGuard], data: { role: 'admin' } },
  { path: 'exam-monitoring', loadComponent: () => import('./modules/admin/exam-monitoring/exam-monitoring.component').then(m => m.ExamMonitoringComponent), canActivate: [authGuard, roleGuard], data: { role: 'admin' } },
  { path: 'manage-exams', loadComponent: () => import('./modules/admin/manage-exams/manage-exams.component').then(m => m.ManageExamsComponent), canActivate: [authGuard, roleGuard], data: { role: 'admin' } },
  {
    path: 'question-bank-suite',
    loadComponent: () => import('./modules/admin/question-bank-suite/question-bank-suite.component').then(m => m.QuestionBankSuiteComponent),
    canActivate: [authGuard, roleGuard],
    data: { role: 'admin' },
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', loadComponent: () => import('./modules/admin/question-bank-suite/question-bank-suite-page.component').then(m => m.QuestionBankSuitePageComponent), data: { page: 'dashboard' } },
      { path: 'prelims/questions', loadComponent: () => import('./modules/admin/question-bank-suite/question-bank-suite-page.component').then(m => m.QuestionBankSuitePageComponent), data: { page: 'questions', kind: 'PRELIMS' } },
      { path: 'mains/questions', loadComponent: () => import('./modules/admin/question-bank-suite/question-bank-suite-page.component').then(m => m.QuestionBankSuitePageComponent), data: { page: 'questions', kind: 'MAINS' } },
      { path: 'mains/essay/tests/:id', loadComponent: () => import('./modules/admin/question-bank-suite/question-bank-suite-page.component').then(m => m.QuestionBankSuitePageComponent), data: { page: 'test-editor', kind: 'MAINS', paper: 'Essay', feature: 'essay' } },
      { path: 'mains/essay/tests', loadComponent: () => import('./modules/admin/question-bank-suite/question-bank-suite-page.component').then(m => m.QuestionBankSuitePageComponent), data: { page: 'tests', kind: 'MAINS', paper: 'Essay', feature: 'essay' } },
      { path: 'mains/essay/main-test', loadComponent: () => import('./modules/admin/question-bank-suite/question-bank-suite-page.component').then(m => m.QuestionBankSuitePageComponent), data: { page: 'tests', kind: 'MAINS', paper: 'Essay', feature: 'essay' } },
      { path: 'mains/essay/answer-writing', loadComponent: () => import('./modules/admin/admin-answer-writing/admin-answer-writing.component').then(m => m.AdminAnswerWritingComponent), data: { section: 'essay' } },
      { path: 'mains/essay/study-materials', loadComponent: () => import('./modules/admin/directory-master/directory-master.component').then(m => m.DirectoryMasterComponent), data: { section: 'essay' } },
      { path: 'mains/essay/mentorship-sessions', loadComponent: () => import('./modules/admin/meeting-admin/meeting-admin.component').then(m => m.MeetingAdminComponent), data: { audience: 'essay' } },
      { path: 'mains/essay/live-test', loadComponent: () => import('./modules/admin/live-test/live-test.component').then(m => m.AdminLiveTestComponent), data: { section: 'essay', subject: 'Essay Paper' } },
      { path: 'mains/essay/import', loadComponent: () => import('./modules/admin/question-bank-suite/question-bank-suite-page.component').then(m => m.QuestionBankSuitePageComponent), data: { page: 'import', kind: 'MAINS', paper: 'Essay', feature: 'essay' } },
      { path: 'mains/essay', loadComponent: () => import('./modules/admin/question-bank-suite/question-bank-suite-page.component').then(m => m.QuestionBankSuitePageComponent), data: { page: 'questions', kind: 'MAINS', paper: 'Essay', feature: 'essay' } },
      { path: 'prelims/main-test', loadComponent: () => import('./modules/admin/question-bank-suite/question-bank-suite-page.component').then(m => m.QuestionBankSuitePageComponent), data: { page: 'tests', kind: 'PRELIMS', feature: 'prelims' } },
      { path: 'prelims/answer-writing', loadComponent: () => import('./modules/admin/admin-answer-writing/admin-answer-writing.component').then(m => m.AdminAnswerWritingComponent), data: { section: 'pre', feature: 'prelims' } },
      { path: 'prelims/study-materials', loadComponent: () => import('./modules/admin/directory-master/directory-master.component').then(m => m.DirectoryMasterComponent), data: { section: 'pre' } },
      { path: 'prelims/mentorship-sessions', loadComponent: () => import('./modules/admin/meeting-admin/meeting-admin.component').then(m => m.MeetingAdminComponent), data: { audience: 'pre' } },
      { path: 'prelims/live-test', loadComponent: () => import('./modules/admin/live-test/live-test.component').then(m => m.AdminLiveTestComponent), data: { section: 'pre', subject: 'Prelims GS' } },
      { path: 'prelims/tests', loadComponent: () => import('./modules/admin/question-bank-suite/question-bank-suite-page.component').then(m => m.QuestionBankSuitePageComponent), data: { page: 'tests', kind: 'PRELIMS', feature: 'prelims' } },
      { path: 'mains-mentorship/main-test', loadComponent: () => import('./modules/admin/question-bank-suite/question-bank-suite-page.component').then(m => m.QuestionBankSuitePageComponent), data: { page: 'tests', kind: 'MAINS', feature: 'mains' } },
      { path: 'mains-mentorship', loadComponent: () => import('./modules/admin/question-bank-suite/question-bank-suite-page.component').then(m => m.QuestionBankSuitePageComponent), data: { page: 'tests', kind: 'MAINS', feature: 'mains' } },
      { path: 'mains-mentorship/mentorship-answer-writing', loadComponent: () => import('./modules/admin/admin-answer-writing/admin-answer-writing.component').then(m => m.AdminAnswerWritingComponent), data: { section: 'mains' } },
      { path: 'mains-mentorship/mentorship-study-materials', loadComponent: () => import('./modules/admin/directory-master/directory-master.component').then(m => m.DirectoryMasterComponent), data: { section: 'mains' } },
      { path: 'mains-mentorship/mentorship-sessions', loadComponent: () => import('./modules/admin/meeting-admin/meeting-admin.component').then(m => m.MeetingAdminComponent), data: { audience: 'mains' } },
      { path: 'mains-mentorship/mentorship-live-test', loadComponent: () => import('./modules/admin/live-test/live-test.component').then(m => m.AdminLiveTestComponent), data: { section: 'mains', subject: 'GS Paper I' } },
      { path: 'mains-mentorship/:id', loadComponent: () => import('./modules/admin/question-bank-suite/question-bank-suite-page.component').then(m => m.QuestionBankSuitePageComponent), data: { page: 'test-editor', kind: 'MAINS', feature: 'mains' } },
      { path: 'mains/mentorship/:id', redirectTo: 'mains-mentorship/:id', pathMatch: 'full' },
      { path: 'mains/mentorship', redirectTo: 'mains-mentorship', pathMatch: 'full' },
      { path: 'mains/tests/:id', redirectTo: 'mains-mentorship/:id', pathMatch: 'full' },
      { path: 'mains/tests', redirectTo: 'mains-mentorship', pathMatch: 'full' },
      { path: 'mains/main-test', redirectTo: 'mains-mentorship/main-test', pathMatch: 'full' },
      { path: 'mains/answer-writing', redirectTo: 'mains-mentorship/mentorship-answer-writing', pathMatch: 'full' },
      { path: 'mains/study-materials', redirectTo: 'mains-mentorship/mentorship-study-materials', pathMatch: 'full' },
      { path: 'mains/mentorship-sessions', redirectTo: 'mains-mentorship/mentorship-sessions', pathMatch: 'full' },
      { path: 'mains/live-test', redirectTo: 'mains-mentorship/mentorship-live-test', pathMatch: 'full' },
      { path: 'mains/qualifying/tests/:id', loadComponent: () => import('./modules/admin/question-bank-suite/question-bank-suite-page.component').then(m => m.QuestionBankSuitePageComponent), data: { page: 'test-editor', kind: 'MAINS', feature: 'qualifying' } },
      { path: 'mains/qualifying/tests', loadComponent: () => import('./modules/admin/question-bank-suite/question-bank-suite-page.component').then(m => m.QuestionBankSuitePageComponent), data: { page: 'tests', kind: 'MAINS', feature: 'qualifying' } },
      { path: 'mains/qualifying/main-test', loadComponent: () => import('./modules/admin/question-bank-suite/question-bank-suite-page.component').then(m => m.QuestionBankSuitePageComponent), data: { page: 'tests', kind: 'MAINS', feature: 'qualifying' } },
      { path: 'mains/qualifying/answer-writing', loadComponent: () => import('./modules/admin/admin-answer-writing/admin-answer-writing.component').then(m => m.AdminAnswerWritingComponent), data: { section: 'qualifying' } },
      { path: 'mains/qualifying/study-materials', loadComponent: () => import('./modules/admin/directory-master/directory-master.component').then(m => m.DirectoryMasterComponent), data: { section: 'qualifying' } },
      { path: 'mains/qualifying/mentorship-sessions', loadComponent: () => import('./modules/admin/meeting-admin/meeting-admin.component').then(m => m.MeetingAdminComponent), data: { audience: 'qualifying' } },
      { path: 'mains/qualifying/live-test', loadComponent: () => import('./modules/admin/live-test/live-test.component').then(m => m.AdminLiveTestComponent), data: { section: 'qualifying', subject: 'Compulsory Paper' } },
      { path: 'mains/optional/tests/:id', loadComponent: () => import('./modules/admin/question-bank-suite/question-bank-suite-page.component').then(m => m.QuestionBankSuitePageComponent), data: { page: 'test-editor', kind: 'MAINS', feature: 'optional' } },
      { path: 'mains/optional/tests', loadComponent: () => import('./modules/admin/question-bank-suite/question-bank-suite-page.component').then(m => m.QuestionBankSuitePageComponent), data: { page: 'tests', kind: 'MAINS', feature: 'optional' } },
      { path: 'mains/optional/main-test', loadComponent: () => import('./modules/admin/question-bank-suite/question-bank-suite-page.component').then(m => m.QuestionBankSuitePageComponent), data: { page: 'tests', kind: 'MAINS', feature: 'optional' } },
      { path: 'mains/optional/answer-writing', loadComponent: () => import('./modules/admin/admin-answer-writing/admin-answer-writing.component').then(m => m.AdminAnswerWritingComponent), data: { section: 'optional' } },
      { path: 'mains/optional/study-materials', loadComponent: () => import('./modules/admin/directory-master/directory-master.component').then(m => m.DirectoryMasterComponent), data: { section: 'optional' } },
      { path: 'mains/optional/mentorship-sessions', loadComponent: () => import('./modules/admin/meeting-admin/meeting-admin.component').then(m => m.MeetingAdminComponent), data: { audience: 'optional' } },
      { path: 'mains/optional/live-test', loadComponent: () => import('./modules/admin/live-test/live-test.component').then(m => m.AdminLiveTestComponent), data: { section: 'optional', subject: 'Optional Paper' } },
      { path: 'prelims/tests/:id', loadComponent: () => import('./modules/admin/question-bank-suite/question-bank-suite-page.component').then(m => m.QuestionBankSuitePageComponent), data: { page: 'test-editor', kind: 'PRELIMS' } },
      { path: 'prelims/import', loadComponent: () => import('./modules/admin/question-bank-suite/question-bank-suite-page.component').then(m => m.QuestionBankSuitePageComponent), data: { page: 'import', kind: 'PRELIMS' } },
      { path: 'mains/import', loadComponent: () => import('./modules/admin/question-bank-suite/question-bank-suite-page.component').then(m => m.QuestionBankSuitePageComponent), data: { page: 'import', kind: 'MAINS' } },
      { path: 'prelims/test-series', loadComponent: () => import('./modules/admin/prelims-test-series/prelims-test-series.component').then(m => m.PrelimsTestSeriesComponent) },
      { path: 'prelims/test-series/create', loadComponent: () => import('./modules/admin/prelims-test-series/prelims-test-series.component').then(m => m.PrelimsTestSeriesComponent) },
      { path: 'prelims/test-series/:id', loadComponent: () => import('./modules/admin/prelims-test-series/prelims-test-series.component').then(m => m.PrelimsTestSeriesComponent) },
      { path: 'mains-test-series/create', loadComponent: () => import('./modules/admin/mains-test-series/mains-test-series.component').then(m => m.MainsTestSeriesComponent) },
      { path: 'mains-test-series/:id', loadComponent: () => import('./modules/admin/mains-test-series/mains-test-series.component').then(m => m.MainsTestSeriesComponent) },
      { path: 'mains-test-series', loadComponent: () => import('./modules/admin/mains-test-series/mains-test-series.component').then(m => m.MainsTestSeriesComponent) },
      { path: 'mains/test-series/create', redirectTo: 'mains-test-series/create', pathMatch: 'full' },
      { path: 'mains/test-series/:id', redirectTo: 'mains-test-series/:id', pathMatch: 'full' },
      { path: 'mains/test-series', redirectTo: 'mains-test-series', pathMatch: 'full' },
      { path: 'setup/tags', redirectTo: 'tags' },
      { path: 'setup/settings', redirectTo: 'settings' },
      { path: 'master', pathMatch: 'full', redirectTo: 'master/exams' },
      { path: 'master/:tab', loadComponent: () => import('./modules/admin/question-bank-suite/question-bank-suite-page.component').then(m => m.QuestionBankSuitePageComponent), data: { page: 'master' } },
      { path: 'tags', loadComponent: () => import('./modules/admin/question-bank-suite/question-bank-suite-page.component').then(m => m.QuestionBankSuitePageComponent), data: { page: 'tags', kind: 'PRELIMS' } },
      { path: 'settings', loadComponent: () => import('./modules/admin/question-bank-suite/question-bank-suite-page.component').then(m => m.QuestionBankSuitePageComponent), data: { page: 'settings' } },
      { path: '**', redirectTo: 'dashboard' }
    ]
  },
  { path: 'manage-batches', loadComponent: () => import('./modules/admin/manage-batches/manage-batches.component').then(m => m.ManageBatchesComponent), canActivate: [authGuard, roleGuard], data: { role: 'admin' } },
  { path: 'manage-plans', loadComponent: () => import('./modules/admin/manage-plans/manage-plans.component').then(m => m.ManagePlansComponent), canActivate: [authGuard, roleGuard], data: { role: 'admin' } },
  // { 
  //   path: 'landing-page', 
  //   loadComponent: () => import('./modules/landing-page/landing-page.component').then(m => m.LandingPageComponent)
  // },
  // { 
  //   path: 'homepage', 
  //   loadComponent: () => import('./modules/homepage/homepage.component').then(m => m.HomepageComponent)
  // },
  { 
    path: 'login', 
    loadComponent: () => import('./modules/auth/login/login.component').then(m => m.LoginComponent)
  },
  // { 
  //   path: 'register', 
  //   loadComponent: () => import('./modules/auth/register/register.component').then(m => m.RegisterComponent)
  // },
  { 
    path: 'dashboard', 
    loadComponent: () => import('./modules/dashboard/dashboard.component').then(m => m.DashboardComponent),
    canActivate: [authGuard]
  },
  { 
    path: 'prelims-tests', 
    loadComponent: () => import('./modules/tests/live-tests/live-tests.component').then(m => m.LiveTestsComponent),
    canActivate: [authGuard]
  },
  { 
    path: 'manage-tests', 
    loadComponent: () => import('./modules/tests/live-tests/live-tests.component').then(m => m.LiveTestsComponent),
    canActivate: [authGuard, roleGuard],
    data: { role: 'admin' }
  },
  { 
    path: 'take-test/:id', 
    loadComponent: () => import('./modules/tests/take-test/take-test.component').then(m => m.TakeTestComponent),
    canActivate: [authGuard, roleGuard],
    data: { role: 'student' }
  },
  { 
    path: 'prelims-results', 
    loadComponent: () => import('./modules/results/results/results.component').then(m => m.ResultsComponent),
    canActivate: [authGuard, roleGuard],
    data: { role: 'admin' }
  },
  { 
    path: 'admin-results', 
    loadComponent: () => import('./modules/results/admin-results/admin-results.component').then(m => m.AdminResultsComponent),
    canActivate: [authGuard, roleGuard],
    data: { role: 'admin' }
  },
  { 
    path: 'result-detail/:id', 
    loadComponent: () => import('./modules/results/result-detail/result-detail.component').then(m => m.ResultDetailComponent),
    canActivate: [authGuard]
  },
  { 
    path: 'students-list', 
    loadComponent: () => import('./modules/admin/students-list/students-list.component').then(m => m.StudentsListComponent),
    canActivate: [authGuard, roleGuard],
    data: { role: 'admin' }
  },
    { path: 'view/:type', component: ResourcesViewComponent }, 
    { 
    path: 'syllabus-master', 
    loadComponent: () => import('./modules/admin/syllabus-master/syllabus-master.component').then(m => m.SyllabusMasterComponent),
    canActivate: [authGuard, roleGuard],
    data: { role: 'admin' }
  },
  { 
  path: 'tag-master', 
  loadComponent: () => import('./modules/admin/tag-master/tag-master.component').then(m => m.TagMasterComponent),
  canActivate: [authGuard, roleGuard],
  data: { role: 'admin' }
  },
  {
  path: 'mains-tag-master',
  loadComponent: () => import('./modules/admin/tag-master/tag-master.component').then(m => m.TagMasterComponent),
  canActivate: [authGuard, roleGuard],
  data: { role: 'admin', section: 'mains' }
  },
  {
  path: 'questions-master', 
  loadComponent: () => import('./modules/admin/questions-master/questions-master.component').then(m => m.QuestionsMasterComponent),
  canActivate: [authGuard, roleGuard],
  data: { role: 'admin' }
  },
  {
  path: 'mains-questions-master',
  loadComponent: () => import('./modules/admin/mains-questions-master/mains-questions-master.component').then(m => m.MainsQuestionsMasterComponent),
  canActivate: [authGuard, roleGuard],
  data: { role: 'admin' }
  },
  {
  path: 'directory-master', 
  loadComponent: () => import('./modules/admin/directory-master/directory-master.component').then(m => m.DirectoryMasterComponent),
  canActivate: [authGuard, roleGuard],
  data: { role: 'admin', section: 'pre' }
  },
  {
  path: 'mains-directory-master',
  redirectTo: 'question-bank-suite/mains-mentorship/mentorship-study-materials',
  pathMatch: 'full'
  },
  {
    path: 'support-tickets',
    loadComponent: () => import('./modules/admin/support-tickets/support-tickets.component').then(m => m.SupportTicketsComponent),
    canActivate: [authGuard, roleGuard],
    data: { role: 'admin' }
  },
  {
  path: 'meeting-admin', 
  loadComponent: () => import('./modules/admin/meeting-admin/meeting-admin.component').then(m => m.MeetingAdminComponent),
  canActivate: [authGuard, roleGuard],
  data: { role: 'admin', audience: 'pre' }
  },
  {
  path: 'mains-meeting-admin',
  redirectTo: 'question-bank-suite/mains-mentorship/mentorship-sessions',
  pathMatch: 'full'
  },
  {
  path: 'admin-mentorship', 
  loadComponent: () => import('./modules/admin/admin-mentorship/admin-mentorship.component').then(m => m.AdminMentorshipComponent),
  canActivate: [authGuard, roleGuard],
  data: { role: 'admin' }
  },
  {
    path: 'announcement-master', 
    loadComponent: () => import('./modules/admin/announcement-master/announcement-master.component').then(m => m.AnnouncementMasterComponent),
    canActivate: [authGuard, roleGuard],
    data: { role: 'admin' }
  },
  {
    path: 'testimonials',
    loadComponent: () => import('./modules/admin/testimonials/testimonials.component').then(m => m.TestimonialsComponent),
    canActivate: [authGuard, roleGuard],
    data: { role: 'admin' }
  },
  {
    path: 'support-features',
    loadComponent: () => import('./modules/admin/support-features/support-features.component').then(m => m.SupportFeaturesComponent),
    canActivate: [authGuard, roleGuard],
    data: { role: 'admin' }
  },
  {
    path: 'app-settings',
    loadComponent: () => import('./modules/admin/app-settings/app-settings.component').then(m => m.AppSettingsComponent),
    canActivate: [authGuard, roleGuard],
    data: { role: 'admin' }
  },
  {
  path: 'free-resource-admin', 
  loadComponent: () => import('./modules/admin/free-resource-admin/free-resource-admin.component').then(m => m.FreeResourceAdminComponent),
  canActivate: [authGuard, roleGuard],
  data: { role: 'admin' }
  },
  {
  path: 'simple-news-admin', 
  loadComponent: () => import('./modules/admin/simple-news-admin/simple-news-admin.component').then(m => m.SimpleNewsAdminComponent),
  canActivate: [authGuard, roleGuard],
  data: { role: 'admin' }
  },
  {
  path: 'live-content-admin', 
  loadComponent: () => import('./modules/admin/live-content-admin/live-content-admin.component').then(m => m.LiveContentAdminComponent),
  canActivate: [authGuard, roleGuard],
  data: { role: 'admin' }
  },

  {
  path: 'demo-test-thinkcivil-ias',
  loadComponent: () => import('./modules/tests/demo-tests/demo-tests.component').then(m => m.DemoTestsComponent),
  canActivate: [authGuard, roleGuard],
  data: { role: 'admin' }
  },
  {
    path: 'demo-test-thinkcivil-ias/:id/results',
    loadComponent: () => import('./modules/tests/demo-tests/demo-test-results.component').then(m => m.DemoTestResultsComponent),
    canActivate: [authGuard, roleGuard],
    data: { role: 'admin' }
  },
  {
    path: 'demo-test-admin/:id/results',
    redirectTo: 'demo-test-thinkcivil-ias/:id/results',
    pathMatch: 'full'
  },
  {
    path: 'demo-test-admin',
    redirectTo: 'demo-test-thinkcivil-ias',
    pathMatch: 'full'
  },
  {
    path: 'demo-test-attempts',
    loadComponent: () => import('./modules/tests/demo-tests/demo-test-attempts.component').then(m => m.DemoTestAttemptsComponent),
    canActivate: [authGuard, roleGuard],
    data: { role: 'admin', attemptType: 'demo' }
  },
  {
    path: 'website-quiz-attempts',
    loadComponent: () => import('./modules/tests/demo-tests/demo-test-attempts.component').then(m => m.DemoTestAttemptsComponent),
    canActivate: [authGuard, roleGuard],
    data: { role: 'admin', attemptType: 'quiz' }
  },
  {
    path: 'website-quiz-attempts/:id',
    loadComponent: () => import('./modules/tests/demo-tests/website-quiz-attempt-detail.component').then(m => m.WebsiteQuizAttemptDetailComponent),
    canActivate: [authGuard, roleGuard],
    data: { role: 'admin' }
  },
  { path: 'quizzes', component: QuizzesComponent, canActivate: [authGuard, roleGuard], data: { role: 'admin' } },
  { path: 'quizzes/:id', component: QuizDetailsComponent, canActivate: [authGuard, roleGuard], data: { role: 'admin' } },
  {
    path: 'manage-coupon', 
    loadComponent: () => import('./modules/admin/manage-coupon/manage-coupon.component').then(m => m.ManageCouponComponent),
    canActivate: [authGuard, roleGuard],
    data: { role: 'admin' }
    },

    {
    path: 'study-module', 
    loadComponent: () => import('./modules/admin/study-module/study-module.component').then(m => m.StudyModuleComponent),
    canActivate: [authGuard, roleGuard],
    data: { role: 'admin' }
    },

    {
    path: 'manage-program', 
    loadComponent: () => import('./modules/admin/manage-programs/manage-programs.component').then(m => m.ManageProgramsComponent),
    canActivate: [authGuard, roleGuard],
    data: { role: 'admin' }
    },

    {
    path: 'answer-writing',
    redirectTo: 'question-bank-suite/mains-mentorship/mentorship-answer-writing',
    pathMatch: 'full'
    },

    {
    path: 'live-test',
    loadComponent: () => import('./modules/admin/live-test/live-test.component').then(m => m.AdminLiveTestComponent),
    canActivate: [authGuard, roleGuard],
    data: { role: 'admin', section: 'mains' }
    },

    {
    path: 'prelims-test-series', 
    loadComponent: () => import('./modules/admin/prelims-test-series/prelims-test-series.component').then(m => m.PrelimsTestSeriesComponent),
    canActivate: [authGuard, roleGuard],
    data: { role: 'admin' }
    },
    { path: 'mains-test-series', redirectTo: 'question-bank-suite/mains-test-series', pathMatch: 'full' },
  { path: '**', component: PageNotFoundComponent }

];
