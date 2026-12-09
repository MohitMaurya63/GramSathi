import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import AdminLayout from '../layouts/AdminLayout';
import ProtectedRoute from './ProtectedRoute';
import VillageLoader from '../components/common/VillageLoader';

// Lazy loading all pages
const Home = lazy(() => import('../pages/Home/Home'));
const Login = lazy(() => import('../pages/Auth/Login'));
const VerifyOtp = lazy(() => import('../pages/Auth/VerifyOtp'));
const ServiceHub = lazy(() => import('../pages/Services/ServiceHub'));
const GramBazaar = lazy(() => import('../pages/Marketplace/GramBazaar'));
const HelpSupport = lazy(() => import('../pages/Marketing/HelpSupport'));
const AddTractor = lazy(() => import('../pages/Tractor/AddTractor'));
const BookTractor = lazy(() => import('../pages/Tractor/BookTractor'));
const AddJCB = lazy(() => import('../pages/JCB/AddJCB'));
const BookJCB = lazy(() => import('../pages/JCB/BookJCB'));
const HireLabour = lazy(() => import('../pages/Labour/HireLabour'));
const BookElectrician = lazy(() => import('../pages/Electrician/BookElectrician'));
const BookPlumber = lazy(() => import('../pages/Plumber/BookPlumber'));
const SchemeList = lazy(() => import('../pages/Schemes/SchemeList'));
const LostFoundList = lazy(() => import('../pages/LostFound/LostFoundList'));
const EmergencyContacts = lazy(() => import('../pages/Emergency/EmergencyContacts'));
const Profile = lazy(() => import('../pages/Profile/Profile'));
const UserBookings = lazy(() => import('../pages/Bookings/UserBookings'));
const ProviderDashboard = lazy(() => import('../pages/Bookings/ProviderDashboard'));
const NearbyServices = lazy(() => import('../pages/Map/NearbyServices'));
const UserNotifications = lazy(() => import('../pages/Notifications/UserNotifications'));
const LocationAvailability = lazy(() => import('../pages/Home/LocationAvailability'));
const MandiPage = lazy(() => import('../pages/Mandi/MandiPage'));
const NewsPage = lazy(() => import('../pages/News/NewsPage'));
const JobsPage = lazy(() => import('../pages/Jobs/JobsPage'));

// New Feature Pages
const AIAssistant = lazy(() => import('../pages/Home/AIAssistant'));
const CropDoctor = lazy(() => import('../pages/Home/CropDoctor'));
const SchemeChecker = lazy(() => import('../pages/Schemes/SchemeChecker'));
const VillageDirectory = lazy(() => import('../pages/Home/VillageDirectory'));
const SOSHistory = lazy(() => import('../pages/Emergency/SOSHistory'));
const KisanTools = lazy(() => import('../pages/Home/KisanTools'));
const PanchayatHub = lazy(() => import('../pages/Home/PanchayatHub'));
const VerifyCertificate = lazy(() => import('../pages/Home/VerifyCertificate'));
const PanchayatPanel = lazy(() => import('../pages/Panchayat/PanchayatPanel'));
const DistrictPanel = lazy(() => import('../pages/Panchayat/DistrictPanel'));
const BlockPanel = lazy(() => import('../pages/Panchayat/BlockPanel'));
const StatePanel = lazy(() => import('../pages/Panchayat/StatePanel'));
const WardPanel = lazy(() => import('../pages/Panchayat/WardPanel'));
const SpecialistConsole = lazy(() => import('../pages/Panchayat/SpecialistConsole'));

// Legal Pages
const Privacy = lazy(() => import('../pages/Marketing/Privacy'));
const Terms = lazy(() => import('../pages/Marketing/Terms'));

// Admin Pages
const DashboardOverview = lazy(() => import('../pages/Admin/DashboardOverview'));
const AdminNotifications = lazy(() => import('../pages/Admin/AdminNotifications'));
const AdminReports = lazy(() => import('../pages/Admin/AdminReports'));

// Admin Data Pages grouped export won't work perfectly with lazy unless we do it like this:
const AdminUsers = lazy(() => import('../pages/Admin/AdminDataPages').then(module => ({ default: module.AdminUsers })));
const AdminProviders = lazy(() => import('../pages/Admin/AdminDataPages').then(module => ({ default: module.AdminProviders })));
const AdminBookings = lazy(() => import('../pages/Admin/AdminDataPages').then(module => ({ default: module.AdminBookings })));
const AdminSchemes = lazy(() => import('../pages/Admin/AdminDataPages').then(module => ({ default: module.AdminSchemes })));
const AdminTractors = lazy(() => import('../pages/Admin/AdminDataPages').then(module => ({ default: module.AdminTractors })));
const AdminJCB = lazy(() => import('../pages/Admin/AdminDataPages').then(module => ({ default: module.AdminJCB })));
const AdminLabour = lazy(() => import('../pages/Admin/AdminDataPages').then(module => ({ default: module.AdminLabour })));
const AdminElectrician = lazy(() => import('../pages/Admin/AdminDataPages').then(module => ({ default: module.AdminElectrician })));
const AdminPlumber = lazy(() => import('../pages/Admin/AdminDataPages').then(module => ({ default: module.AdminPlumber })));
const AdminEmergency = lazy(() => import('../pages/Admin/AdminDataPages').then(module => ({ default: module.AdminEmergency })));
const AdminLostFound = lazy(() => import('../pages/Admin/AdminDataPages').then(module => ({ default: module.AdminLostFound })));
const AdminSettings = lazy(() => import('../pages/Admin/AdminSettings'));
const AdminVerifications = lazy(() => import('../pages/Admin/AdminVerifications'));
const AdminCMS = lazy(() => import('../pages/Admin/AdminCMS'));
const AdminActivityLogs = lazy(() => import('../pages/Admin/AdminActivityLogs'));
const AdminRoles = lazy(() => import('../pages/Admin/AdminRoles'));
const AdminSupport = lazy(() => import('../pages/Admin/AdminSupport'));
const AdminDynamicServices = lazy(() => import('../pages/Admin/AdminDynamicServices'));
const NotFound = lazy(() => import('../pages/NotFound'));

const SchemeDetails = lazy(() => import('../pages/Schemes/SchemeDetails'));


const AppRoutes = () => {
  return (
    <Suspense fallback={<VillageLoader />}>
      <Routes>
        <Route path="/" element={<MainLayout />}>
          <Route index element={<Home />} />
          <Route path="login" element={<Login />} />
          <Route path="verify-otp" element={<VerifyOtp />} />
          {/* Unified Service Marketplace Hub (with backward-compatible routes) */}
          <Route path="services" element={<ServiceHub initialTab="tractor" />} />
          <Route path="tractors" element={<ServiceHub initialTab="tractor" />} />
          <Route path="jcb" element={<ServiceHub initialTab="jcb" />} />
          <Route path="labour" element={<ServiceHub initialTab="labour" />} />
          <Route path="electricians" element={<ServiceHub initialTab="electrician" />} />
          <Route path="plumbers" element={<ServiceHub initialTab="plumber" />} />

          <Route element={<ProtectedRoute />}>
            <Route path="tractors/book/:id" element={<BookTractor />} />
            <Route path="jcb/book/:id" element={<BookJCB />} />
            <Route path="labour/hire/:id" element={<HireLabour />} />
            <Route path="electricians/book/:id" element={<BookElectrician />} />
            <Route path="plumbers/book/:id" element={<BookPlumber />} />
          </Route>
          <Route element={<ProtectedRoute allowedRoles={['provider', 'admin', 'super_admin']} />}>
            <Route path="tractors/add" element={<AddTractor />} />
            <Route path="jcb/add" element={<AddJCB />} />
          </Route>

          <Route path="schemes" element={<SchemeList />} />
          <Route path="schemes/:id" element={<SchemeDetails />} />
          <Route path="lost-found" element={<LostFoundList />} />
          <Route path="emergency" element={<EmergencyContacts />} />
          <Route path="nearby-services" element={<NearbyServices />} />
          <Route path="nearby" element={<NearbyServices />} />
          <Route path="location-availability" element={<LocationAvailability />} />

          {/* Compact Help & Support (consolidates About, FAQ, Contact) */}
          <Route path="help" element={<HelpSupport />} />
          <Route path="about" element={<HelpSupport />} />
          <Route path="contact" element={<HelpSupport />} />
          <Route path="faq" element={<HelpSupport />} />
          <Route path="privacy" element={<Privacy />} />
          <Route path="terms" element={<Terms />} />

          <Route path="mandi" element={<MandiPage />} />
          <Route path="news" element={<NewsPage />} />
          <Route path="jobs" element={<JobsPage />} />

          {/* Unified Gram Bazaar (Marketplace + Livestock) */}
          <Route path="marketplace" element={<GramBazaar initialTab="products" />} />
          <Route path="livestock-marketplace" element={<GramBazaar initialTab="livestock" />} />

          <Route path="ai-assistant" element={<AIAssistant />} />
          <Route path="crop-doctor" element={<CropDoctor />} />
          <Route path="scheme-checker" element={<SchemeChecker />} />
          <Route path="village-directory" element={<VillageDirectory />} />
          <Route path="kisan-tools" element={<KisanTools />} />
          <Route path="panchayat" element={<PanchayatHub />} />
          <Route path="verify-certificate/:id" element={<VerifyCertificate />} />

          <Route element={<ProtectedRoute />}>
            <Route path="profile" element={<Profile />} />
            <Route path="bookings" element={<UserBookings />} />
            <Route path="notifications" element={<UserNotifications />} />
            <Route path="sos-history" element={<SOSHistory />} />
          </Route>
        </Route>
        
        <Route element={<ProtectedRoute allowedRoles={['state_admin', 'admin', 'super_admin']} />}>
          <Route path="/state-panel" element={<StatePanel />} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['district_admin', 'admin', 'super_admin']} />}>
          <Route path="/district-panel" element={<DistrictPanel standalone />} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['block_admin', 'admin', 'super_admin']} />}>
          <Route path="/block-panel" element={<BlockPanel />} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['panchayat_admin', 'sachiv', 'admin', 'super_admin']} />}>
          <Route path="/panchayat-panel" element={<PanchayatPanel standalone />} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['ward_member', 'admin', 'super_admin']} />}>
          <Route path="/ward-panel" element={<WardPanel standalone />} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['lekhpal', 'admin', 'super_admin']} />}>
          <Route path="/lekhpal-panel" element={<SpecialistConsole roleKey="lekhpal" />} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['csc_operator', 'admin', 'super_admin']} />}>
          <Route path="/csc-panel" element={<SpecialistConsole roleKey="csc_operator" />} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['krishi_expert', 'admin', 'super_admin']} />}>
          <Route path="/krishi-panel" element={<SpecialistConsole roleKey="krishi_expert" />} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['health_worker', 'admin', 'super_admin']} />}>
          <Route path="/health-panel" element={<SpecialistConsole roleKey="health_worker" />} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['provider', 'admin', 'super_admin']} />}>
          <Route path="/provider/dashboard" element={<ProviderDashboard standalone />} />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['admin', 'super_admin']} />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<DashboardOverview />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="providers" element={<AdminProviders />} />
            <Route path="verifications" element={<AdminVerifications />} />
            <Route path="bookings" element={<AdminBookings />} />
            <Route path="state-monitor" element={<StatePanel standalone={false} />} />
            <Route path="district-panchayats" element={<DistrictPanel />} />
            <Route path="block-monitor" element={<BlockPanel standalone={false} />} />
            <Route path="panchayat" element={<PanchayatPanel />} />
            <Route path="ward-monitor" element={<WardPanel standalone={false} />} />
            <Route path="lekhpal" element={<SpecialistConsole roleKey="lekhpal" standalone={false} />} />
            <Route path="csc" element={<SpecialistConsole roleKey="csc_operator" standalone={false} />} />
            <Route path="krishi" element={<SpecialistConsole roleKey="krishi_expert" standalone={false} />} />
            <Route path="health" element={<SpecialistConsole roleKey="health_worker" standalone={false} />} />
            <Route path="schemes" element={<AdminSchemes />} />
            <Route path="services" element={<AdminDynamicServices />} />
            <Route path="tractors" element={<AdminTractors />} />
            <Route path="jcb" element={<AdminJCB />} />
            <Route path="labour" element={<AdminLabour />} />
            <Route path="electricians" element={<AdminElectrician />} />
            <Route path="plumbers" element={<AdminPlumber />} />
            <Route path="emergency" element={<AdminEmergency />} />
            <Route path="lost-found" element={<AdminLostFound />} />
            <Route path="notifications" element={<AdminNotifications />} />
            <Route path="support" element={<AdminSupport />} />
            <Route path="analytics" element={<AdminReports />} />
            <Route path="settings" element={<AdminSettings />} />
            <Route path="profile" element={<Profile />} />
            <Route path="cms" element={<AdminCMS />} />
            
            {/* Super Admin Only Routes */}
            <Route element={<ProtectedRoute allowedRoles={['super_admin']} />}>
              <Route path="logs" element={<AdminActivityLogs />} />
              <Route path="roles" element={<AdminRoles />} />
              <Route path="backups" element={<Navigate to="/admin/settings" replace />} />
              <Route path="smtp" element={<Navigate to="/admin/settings" replace />} />
              <Route path="api-config" element={<Navigate to="/admin/settings" replace />} />
            </Route>
          </Route>
        </Route>

        {/* Catch-all 404 Page */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
};

export default AppRoutes;
