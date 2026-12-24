import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import './index.css';
import App from './App.jsx';
import AboutUsPage from './pages/AboutUsPage.jsx';
import ContactUsPage from './pages/ContactUsPage.jsx';
import FraudAlertPage from './pages/FraudAlertPage.jsx';
import JobAlertsPage from './pages/JobAlertsPage.jsx';
import CareerSolutionsPage from './pages/CareerSolutionsPage.jsx';
import CareerInsightsPage from './pages/CareerInsightsPage.jsx';
import SalaryGuidePage from './pages/SalaryGuidePage.jsx';
import InterviewPrepPage from './pages/InterviewPrepPage.jsx';
import FaqsPage from './pages/FaqsPage.jsx';
import RecruiterIndiaPage from './pages/RecruiterIndiaPage.jsx';
import TrendingBlogsPage from './pages/TrendingBlogsPage.jsx';
import TrendingJobsPage from './pages/TrendingJobsPage.jsx';
import PublicJobsPage from './pages/PublicJobsPage.jsx';
import PublicJobDetailPage from './pages/PublicJobDetailPage.jsx';
import CompaniesPage from './pages/CompaniesPage.jsx';
import LegalPage from './pages/LegalPage.jsx';
import { CandidateAuthProvider } from './candidate/context/CandidateAuthContext.jsx';
import { ProtectedCandidateRoute, PublicOnlyCandidateRoute } from './candidate/components/ProtectedRoute.jsx';
import CandidateLayout from './candidate/components/CandidateLayout.jsx';
import CandidateLogin from './candidate/pages/CandidateLogin.jsx';
import CandidateRegister from './candidate/pages/CandidateRegister.jsx';
import CandidateForgotPassword from './candidate/pages/CandidateForgotPassword.jsx';
import CandidateResetPassword from './candidate/pages/CandidateResetPassword.jsx';
import CandidateVerifyEmail from './candidate/pages/CandidateVerifyEmail.jsx';
import CandidateOnboarding from './candidate/pages/CandidateOnboarding.jsx';
import DashboardHome from './candidate/pages/DashboardHome.jsx';
import MyProfile from './candidate/pages/MyProfile.jsx';
import ResumeTools from './candidate/pages/ResumeTools.jsx';
import FindJobs from './candidate/pages/FindJobs.jsx';
import JobDetailPage from './candidate/pages/JobDetailPage.jsx';
import MyApplications from './candidate/pages/MyApplications.jsx';
import CompaniesRecruiters from './candidate/pages/CompaniesRecruiters.jsx';
import InterviewsAssessments from './candidate/pages/InterviewsAssessments.jsx';
import CareerDevelopment from './candidate/pages/CareerDevelopment.jsx';
import CommunicationPage from './candidate/pages/CommunicationPage.jsx';
import AccountSupport from './candidate/pages/AccountSupport.jsx';
import DailyQuizPage from './candidate/pages/DailyQuizPage.jsx';
import DailyQuizDetailsPage from './candidate/pages/DailyQuizDetailsPage.jsx';
import RoleDetailsPage from './candidate/pages/RoleDetailsPage.jsx';
import LearningPlanPage from './candidate/pages/LearningPlanPage.jsx';
import LeaderboardPage from './candidate/pages/LeaderboardPage.jsx';

import { CompanyAuthProvider } from './company/context/CompanyAuthContext.jsx';
import { ProtectedCompanyRoute, PublicOnlyCompanyRoute } from './company/components/CompanyProtectedRoute.jsx';
import CompanyLayout from './company/components/CompanyLayout.jsx';
import CompanyLogin from './company/pages/CompanyLogin.jsx';
import CompanyRegister from './company/pages/CompanyRegister.jsx';
import CompanyForgotPassword from './company/pages/CompanyForgotPassword.jsx';
import CompanyResetPassword from './company/pages/CompanyResetPassword.jsx';
import CompanyVerifyEmail from './company/pages/CompanyVerifyEmail.jsx';
import CompanyAcceptInvite from './company/pages/CompanyAcceptInvite.jsx';
import CompanyVerification from './company/pages/CompanyVerification.jsx';
import CompanySetup from './company/pages/CompanySetup.jsx';
import CompanyDashboard from './company/pages/CompanyDashboard.jsx';
import CompanyProfile from './company/pages/CompanyProfile.jsx';
import CompanyTeam from './company/pages/CompanyTeam.jsx';
import CompanyRequisitions from './company/pages/CompanyRequisitions.jsx';
import CompanyJobs from './company/pages/CompanyJobs.jsx';
import CompanyAnalytics from './company/pages/CompanyAnalytics.jsx';
import CompanyCandidates from './company/pages/CompanyCandidates.jsx';
import CompanyApplications from './company/pages/CompanyApplications.jsx';
import CompanyPipeline from './company/pages/CompanyPipeline.jsx';
import CompanyInterviews from './company/pages/CompanyInterviews.jsx';
import CompanyOffers from './company/pages/CompanyOffers.jsx';
import CompanyCommunication from './company/pages/CompanyCommunication.jsx';
import CompanySettings from './company/pages/CompanySettings.jsx';

import { SuperAdminAuthProvider } from './superAdmin/context/SuperAdminAuthContext.jsx';
import { ProtectedSuperAdminRoute, PublicOnlySuperAdminRoute } from './superAdmin/components/SuperAdminProtectedRoute.jsx';
import SuperAdminLayout from './superAdmin/components/SuperAdminLayout.jsx';
import SuperAdminLogin from './superAdmin/pages/SuperAdminLogin.jsx';
import SuperAdminForgotPassword from './superAdmin/pages/SuperAdminForgotPassword.jsx';
import SuperAdminResetPassword from './superAdmin/pages/SuperAdminResetPassword.jsx';
import SuperAdminDashboard from './superAdmin/pages/SuperAdminDashboard.jsx';
import SuperAdminAnalytics from './superAdmin/pages/SuperAdminAnalytics.jsx';
import SuperAdminUsers from './superAdmin/pages/SuperAdminUsers.jsx';
import SuperAdminAdmins from './superAdmin/pages/SuperAdminAdmins.jsx';
import SuperAdminCompanies from './superAdmin/pages/SuperAdminCompanies.jsx';
import SuperAdminJobModeration from './superAdmin/pages/SuperAdminJobModeration.jsx';
import SuperAdminRecruitment from './superAdmin/pages/SuperAdminRecruitment.jsx';
import SuperAdminMasterData from './superAdmin/pages/SuperAdminMasterData.jsx';
import SuperAdminContent from './superAdmin/pages/SuperAdminContent.jsx';
import SuperAdminAds from './superAdmin/pages/SuperAdminAds.jsx';
import SuperAdminFinance from './superAdmin/pages/SuperAdminFinance.jsx';
import SuperAdminAI from './superAdmin/pages/SuperAdminAI.jsx';
import SuperAdminIntegrations from './superAdmin/pages/SuperAdminIntegrations.jsx';
import SuperAdminSupport from './superAdmin/pages/SuperAdminSupport.jsx';
import SuperAdminSecurity from './superAdmin/pages/SuperAdminSecurity.jsx';
import SuperAdminSystem from './superAdmin/pages/SuperAdminSystem.jsx';
import SuperAdminSettings from './superAdmin/pages/SuperAdminSettings.jsx';
import ExamProctoringAdminPanel from './superAdmin/components/ExamProctoringAdminPanel.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <CandidateAuthProvider>
        <CompanyAuthProvider>
          <SuperAdminAuthProvider>
          <Routes>
            <Route path="/" element={<App />} />
            <Route path="/about-us" element={<AboutUsPage />} />
            <Route path="/contact-us" element={<ContactUsPage />} />
            <Route path="/fraud-alert" element={<FraudAlertPage />} />
            <Route path="/job-alerts" element={<JobAlertsPage />} />
            <Route path="/career-solutions" element={<CareerSolutionsPage />} />
            <Route path="/career-insights" element={<CareerInsightsPage />} />
            <Route path="/salary-guide" element={<SalaryGuidePage />} />
            <Route path="/interview-prep" element={<InterviewPrepPage />} />
            <Route path="/faqs" element={<FaqsPage />} />
            <Route path="/recruiter-india" element={<RecruiterIndiaPage />} />
            <Route path="/trending-blogs" element={<TrendingBlogsPage />} />
            <Route path="/trending-jobs" element={<TrendingJobsPage />} />
            <Route path="/jobs" element={<PublicJobsPage />} />
            <Route path="/jobs/:jobId" element={<PublicJobDetailPage />} />
            <Route path="/companies" element={<CompaniesPage />} />
            <Route path="/legal/:doc" element={<LegalPage />} />

            {/* Candidate Portal */}
            <Route path="/candidate/login" element={<PublicOnlyCandidateRoute><CandidateLogin /></PublicOnlyCandidateRoute>} />
            <Route path="/candidate/register" element={<PublicOnlyCandidateRoute><CandidateRegister /></PublicOnlyCandidateRoute>} />
            <Route path="/candidate/forgot-password" element={<CandidateForgotPassword />} />
            <Route path="/candidate/reset-password" element={<CandidateResetPassword />} />
            <Route path="/candidate/verify-email" element={<CandidateVerifyEmail />} />

            <Route element={<ProtectedCandidateRoute />}>
              <Route path="/candidate/onboarding" element={<CandidateOnboarding />} />
              <Route path="/candidate/quiz/:quizTitle" element={<DailyQuizPage />} />
              <Route path="/candidate/quiz-details/:quizTitle" element={<DailyQuizDetailsPage />} />
              <Route path="/candidate/role/:roleTitle" element={<RoleDetailsPage />} />
              <Route path="/candidate/learning-plan" element={<LearningPlanPage />} />
              <Route path="/candidate/leaderboard" element={<LeaderboardPage />} />
              <Route element={<CandidateLayout />}>
                <Route path="/candidate/dashboard" element={<DashboardHome />} />
                <Route path="/candidate/profile" element={<MyProfile />} />
                <Route path="/candidate/resume" element={<ResumeTools />} />
                <Route path="/candidate/jobs" element={<FindJobs />} />
                <Route path="/candidate/jobs/:jobId" element={<JobDetailPage />} />
                <Route path="/candidate/applications" element={<MyApplications />} />
                <Route path="/candidate/companies" element={<CompaniesRecruiters />} />
                <Route path="/candidate/interviews" element={<InterviewsAssessments />} />
                <Route path="/candidate/career" element={<CareerDevelopment />} />
                <Route path="/candidate/communication" element={<CommunicationPage />} />
                <Route path="/candidate/account" element={<AccountSupport />} />
              </Route>
            </Route>
            <Route path="/candidate" element={<Navigate to="/candidate/login" replace />} />

            {/* Company Portal */}
            <Route path="/company/login" element={<PublicOnlyCompanyRoute><CompanyLogin /></PublicOnlyCompanyRoute>} />
            <Route path="/company/register" element={<PublicOnlyCompanyRoute><CompanyRegister /></PublicOnlyCompanyRoute>} />
            <Route path="/company/forgot-password" element={<CompanyForgotPassword />} />
            <Route path="/company/reset-password" element={<CompanyResetPassword />} />
            <Route path="/company/verify-email" element={<CompanyVerifyEmail />} />
            <Route path="/company/accept-invite" element={<CompanyAcceptInvite />} />

            <Route element={<ProtectedCompanyRoute />}>
              <Route path="/company/verification" element={<CompanyVerification />} />
              <Route path="/company/setup" element={<CompanySetup />} />
              <Route element={<CompanyLayout />}>
                <Route path="/company/dashboard" element={<CompanyDashboard />} />
                <Route path="/company/profile" element={<CompanyProfile />} />
                <Route path="/company/team" element={<CompanyTeam />} />
                <Route path="/company/requisitions" element={<CompanyRequisitions />} />
                <Route path="/company/jobs" element={<CompanyJobs />} />
                <Route path="/company/job-analytics" element={<CompanyAnalytics />} />
                <Route path="/company/candidates" element={<CompanyCandidates />} />
                <Route path="/company/applications" element={<CompanyApplications />} />
                <Route path="/company/recruitment-pipeline" element={<CompanyPipeline />} />
                <Route path="/company/interviews" element={<CompanyInterviews />} />
                <Route path="/company/offers" element={<CompanyOffers />} />
                <Route path="/company/communication" element={<CompanyCommunication />} />
                <Route path="/company/settings" element={<CompanySettings />} />
              </Route>
            </Route>
            <Route path="/company" element={<Navigate to="/company/login" replace />} />

            {/* Super Admin Portal */}
            <Route path="/super-admin/login" element={<PublicOnlySuperAdminRoute><SuperAdminLogin /></PublicOnlySuperAdminRoute>} />
            <Route path="/super-admin/forgot-password" element={<SuperAdminForgotPassword />} />
            <Route path="/super-admin/reset-password" element={<SuperAdminResetPassword />} />

            <Route element={<ProtectedSuperAdminRoute />}>
              <Route element={<SuperAdminLayout />}>
                <Route path="/super-admin/dashboard" element={<SuperAdminDashboard />} />
                <Route path="/super-admin/analytics" element={<SuperAdminAnalytics />} />
                <Route path="/super-admin/users" element={<SuperAdminUsers />} />
                <Route path="/super-admin/admin-management" element={<SuperAdminAdmins />} />
                <Route path="/super-admin/companies" element={<SuperAdminCompanies />} />
                <Route path="/super-admin/job-moderation" element={<SuperAdminJobModeration />} />
                <Route path="/super-admin/recruitment-monitoring" element={<SuperAdminRecruitment />} />
                <Route path="/super-admin/master-data" element={<SuperAdminMasterData />} />
                <Route path="/super-admin/content-management" element={<SuperAdminContent />} />
                <Route path="/super-admin/advertisements" element={<SuperAdminAds />} />
                <Route path="/super-admin/finance" element={<SuperAdminFinance />} />
                <Route path="/super-admin/ai-management" element={<SuperAdminAI />} />
                <Route path="/super-admin/integrations" element={<SuperAdminIntegrations />} />
                <Route path="/super-admin/support" element={<SuperAdminSupport />} />
                <Route path="/super-admin/security" element={<SuperAdminSecurity />} />
                <Route path="/super-admin/system-monitoring" element={<SuperAdminSystem />} />
                <Route path="/super-admin/exam-proctoring" element={<ExamProctoringAdminPanel />} />
                <Route path="/super-admin/settings" element={<SuperAdminSettings />} />
              </Route>
            </Route>
            <Route path="/super-admin" element={<Navigate to="/super-admin/login" replace />} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </SuperAdminAuthProvider>
        </CompanyAuthProvider>
      </CandidateAuthProvider>
    </BrowserRouter>
  </StrictMode>
);
