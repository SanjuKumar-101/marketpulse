import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute, PublicRoute } from './components/ProtectedRoute';
import { DashboardLayout } from './layouts/DashboardLayout';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { DashboardOverview } from './pages/DashboardOverview';
import { Companies } from './pages/Companies';

const DashboardSales = () => <div className="card"><div className="card-body"><h2 className="text-xl font-bold">Sales Dashboard</h2><p className="text-gray-500">Coming soon...</p></div></div>;
const DashboardMarketing = () => <div className="card"><div className="card-body"><h2 className="text-xl font-bold">Marketing Dashboard</h2><p className="text-gray-500">Coming soon...</p></div></div>;
const DashboardIntent = () => <div className="card"><div className="card-body"><h2 className="text-xl font-bold">Intent Intelligence</h2><p className="text-gray-500">Coming soon...</p></div></div>;

const Contacts = () => <div className="card"><div className="card-body"><h2 className="text-xl font-bold">Contacts</h2><p className="text-gray-500">Coming soon...</p></div></div>;
const IntentScores = () => <div className="card"><div className="card-body"><h2 className="text-xl font-bold">Intent Scores</h2><p className="text-gray-500">Coming soon...</p></div></div>;
const Deals = () => <div className="card"><div className="card-body"><h2 className="text-xl font-bold">Deals</h2><p className="text-gray-500">Coming soon...</p></div></div>;
const Campaigns = () => <div className="card"><div className="card-body"><h2 className="text-xl font-bold">Campaigns</h2><p className="text-gray-500">Coming soon...</p></div></div>;
const Activities = () => <div className="card"><div className="card-body"><h2 className="text-xl font-bold">Activities</h2><p className="text-gray-500">Coming soon...</p></div></div>;
const Tasks = () => <div className="card"><div className="card-body"><h2 className="text-xl font-bold">Tasks</h2><p className="text-gray-500">Coming soon...</p></div></div>;
const Notifications = () => <div className="card"><div className="card-body"><h2 className="text-xl font-bold">Notifications</h2><p className="text-gray-500">Coming soon...</p></div></div>;
const Integrations = () => <div className="card"><div className="card-body"><h2 className="text-xl font-bold">Integrations</h2><p className="text-gray-500">Coming soon...</p></div></div>;
const Users = () => <div className="card"><div className="card-body"><h2 className="text-xl font-bold">Users</h2><p className="text-gray-500">Coming soon...</p></div></div>;
const Settings = () => <div className="card"><div className="card-body"><h2 className="text-xl font-bold">Settings</h2><p className="text-gray-500">Coming soon...</p></div></div>;
const Profile = () => <div className="card"><div className="card-body"><h2 className="text-xl font-bold">Profile</h2><p className="text-gray-500">Coming soon...</p></div></div>;
const Unauthorized = () => <div className="min-h-screen flex items-center justify-center"><div className="text-center"><h1 className="text-4xl font-bold text-danger-600">403</h1><p className="text-gray-600 mt-4">Unauthorized Access</p></div></div>;

function App() {
  return (
    <Routes>
      <Route element={<PublicRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<div className="min-h-screen flex items-center justify-center"><div className="card w-full max-w-md"><div className="card-body"><h2 className="text-xl font-bold">Forgot Password</h2><p className="text-gray-500 mt-4">Coming soon...</p></div></div></div>} />
        <Route path="/reset-password" element={<div className="min-h-screen flex items-center justify-center"><div className="card w-full max-w-md"><div className="card-body"><h2 className="text-xl font-bold">Reset Password</h2><p className="text-gray-500 mt-4">Coming soon...</p></div></div></div>} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<DashboardOverview />} />
          <Route path="sales" element={<DashboardSales />} />
          <Route path="marketing" element={<DashboardMarketing />} />
          <Route path="intent" element={<DashboardIntent />} />
        </Route>

        <Route path="/companies" element={<Companies />} />
        <Route path="/contacts" element={<Contacts />} />
        <Route path="/intent-scores" element={<IntentScores />} />
        <Route path="/deals" element={<Deals />} />
        <Route path="/campaigns" element={<Campaigns />} />
        <Route path="/activities" element={<Activities />} />
        <Route path="/tasks" element={<Tasks />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/integrations" element={<Integrations />} />
        <Route path="/users" element={<Users />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/profile" element={<Profile />} />
      </Route>

      <Route path="/unauthorized" element={<Unauthorized />} />

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default App;