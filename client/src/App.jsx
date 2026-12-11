import { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import MainLayout from './layouts/MainLayout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Spinner from './components/Spinner.jsx';
import Home from './pages/Home.jsx';
import Browse from './pages/Browse.jsx';

const CategoryDetails = lazy(() => import('./pages/CategoryDetails.jsx'));
const ProductDetails = lazy(() => import('./pages/ProductDetails.jsx'));
const Login = lazy(() => import('./pages/Login.jsx'));
const Register = lazy(() => import('./pages/Register.jsx'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword.jsx'));
const ResetPassword = lazy(() => import('./pages/ResetPassword.jsx'));
const About = lazy(() => import('./pages/About.jsx'));
const Contact = lazy(() => import('./pages/Contact.jsx'));
const Profile = lazy(() => import('./pages/Profile.jsx'));
const CustomerDashboard = lazy(() => import('./pages/CustomerDashboard.jsx'));
const MyBookings = lazy(() => import('./pages/MyBookings.jsx'));
const BookingDetails = lazy(() => import('./pages/BookingDetails.jsx'));
const Wishlist = lazy(() => import('./pages/Wishlist.jsx'));
const PaymentHistory = lazy(() => import('./pages/PaymentHistory.jsx'));
const Notifications = lazy(() => import('./pages/Notifications.jsx'));
const Messages = lazy(() => import('./pages/Messages.jsx'));
const OwnerDashboard = lazy(() => import('./pages/OwnerDashboard.jsx'));
const MyListings = lazy(() => import('./pages/MyListings.jsx'));
const CreateListing = lazy(() => import('./pages/CreateListing.jsx'));
const EditListing = lazy(() => import('./pages/EditListing.jsx'));
const BookingRequests = lazy(() => import('./pages/BookingRequests.jsx'));
const RentalManagement = lazy(() => import('./pages/RentalManagement.jsx'));
const Earnings = lazy(() => import('./pages/Earnings.jsx'));
const OwnerReviews = lazy(() => import('./pages/OwnerReviews.jsx'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard.jsx'));
const UserManagement = lazy(() => import('./pages/UserManagement.jsx'));
const ProductModeration = lazy(() => import('./pages/ProductModeration.jsx'));
const BookingManagement = lazy(() => import('./pages/BookingManagement.jsx'));
const CategoryManagement = lazy(() => import('./pages/CategoryManagement.jsx'));
const AdminDisputes = lazy(() => import('./pages/AdminDisputes.jsx'));
const AdminReports = lazy(() => import('./pages/AdminReports.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));

export default function App() {
  return (
    <Suspense fallback={<Spinner label="Loading page" />}>
      <Routes>
        <Route element={<MainLayout />}>
          <Route index element={<Home />} />
          <Route path="browse" element={<Browse />} />
          <Route path="categories/:slug" element={<CategoryDetails />} />
          <Route path="products/:id" element={<ProductDetails />} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route path="forgot-password" element={<ForgotPassword />} />
          <Route path="reset-password" element={<ResetPassword />} />
          <Route path="about" element={<About />} />
          <Route path="contact" element={<Contact />} />

          <Route element={<ProtectedRoute />}>
            <Route path="profile" element={<Profile />} />
            <Route path="customer/dashboard" element={<CustomerDashboard />} />
            <Route path="customer/bookings" element={<MyBookings />} />
            <Route path="customer/wishlist" element={<Wishlist />} />
            <Route path="customer/payments" element={<PaymentHistory />} />
            <Route path="bookings/:id" element={<BookingDetails />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="messages" element={<Messages />} />
            <Route path="messages/:conversationId" element={<Messages />} />
          </Route>

          <Route element={<ProtectedRoute roles={['owner']} />}>
            <Route path="owner/dashboard" element={<OwnerDashboard />} />
            <Route path="owner/listings" element={<MyListings />} />
            <Route path="owner/listings/new" element={<CreateListing />} />
            <Route path="owner/listings/:id/edit" element={<EditListing />} />
            <Route path="owner/requests" element={<BookingRequests />} />
            <Route path="owner/rentals" element={<RentalManagement />} />
            <Route path="owner/earnings" element={<Earnings />} />
            <Route path="owner/reviews" element={<OwnerReviews />} />
          </Route>

          <Route element={<ProtectedRoute roles={['admin']} />}>
            <Route path="admin/dashboard" element={<AdminDashboard />} />
            <Route path="admin/users" element={<UserManagement />} />
            <Route path="admin/products" element={<ProductModeration />} />
            <Route path="admin/bookings" element={<BookingManagement />} />
            <Route path="admin/categories" element={<CategoryManagement />} />
            <Route path="admin/disputes" element={<AdminDisputes />} />
            <Route path="admin/reports" element={<AdminReports />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
