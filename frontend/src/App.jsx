import { lazy, Suspense } from "react";
import { Toaster } from "react-hot-toast";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import Footer from "./components/Footer";
import Loading from "./components/Loading";
import Navbar from "./components/Navbar";
import Notice from "./components/Notice";
import PlaceDialog from "./components/PlaceDialog";
import RequireLogin from "./components/RequireLogin";
import ScrollToTop from "./components/ScrollToTop";
import VerifyEmailBanner from "./components/VerifyEmailBanner";
import { useAppContext } from "./context/useAppContext";
import { usePlace } from "./context/usePlace";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";

// Loaded when first visited, which keeps the first page small
const AllItems = lazy(() => import("./pages/AllItems"));
const Chat = lazy(() => import("./pages/Chat"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ItemDetails = lazy(() => import("./pages/ItemDetails"));
const Messages = lazy(() => import("./pages/Messages"));
const MyBookings = lazy(() => import("./pages/Mybookings"));
const PaymentSuccess = lazy(() => import("./pages/PaymentSuccess"));
const Profile = lazy(() => import("./pages/Profile"));
const RentalMap = lazy(() => import("./components/RentalMap"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const Support = lazy(() => import("./pages/Support"));
const VerifyEmail = lazy(() => import("./pages/VerifyEmail"));
const Wishlist = lazy(() => import("./pages/Wishlist"));
const AddItem = lazy(() => import("./pages/owner/AddItem"));
const Dashboard = lazy(() => import("./pages/owner/Dashboard"));
const EditItem = lazy(() => import("./pages/owner/EditItem"));
const Layout = lazy(() => import("./pages/owner/Layout"));
const ManageBookings = lazy(() => import("./pages/owner/ManageBookings"));
const ManageItems = lazy(() => import("./pages/owner/ManageItems"));

const NotFound = () => {
  const navigate = useNavigate();
  return (
    <Notice
      title="Page not found"
      text="The link may be old or mistyped."
      action="Go to home"
      onAction={() => navigate("/")}
    />
  );
};

const App = () => {
  const { showLogin, showRegister } = useAppContext();
  const { showPlaces } = usePlace();
  const isOwnerPath = useLocation().pathname.startsWith("/owner");

  return (
    <>
      <Toaster containerStyle={{ zIndex: 3000 }} toastOptions={{ className: "!rounded-xl !text-sm !font-medium !text-ink !shadow-pop" }} />
      <ScrollToTop />
      {showPlaces && <PlaceDialog />}
      {showLogin && <Login />}
      {showRegister && <Register />}
      {!isOwnerPath && <Navbar />}
      <VerifyEmailBanner />
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/all-items" element={<AllItems />} />
          <Route path="/item/:id" element={<ItemDetails />} />
          <Route path="/map" element={<RentalMap />} />
          <Route path="/support" element={<Support />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          {/* Login and register are dialogs; these old addresses lead to pages that open them */}
          <Route path="/login" element={<Navigate to="/profile" replace />} />
          <Route path="/register" element={<Navigate to="/profile" replace />} />

          <Route element={<RequireLogin />}>
            <Route path="/profile" element={<Profile />} />
            <Route path="/my-bookings" element={<MyBookings />} />
            <Route path="/payment-success" element={<PaymentSuccess />} />
            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="/messages" element={<Messages />} />
            <Route path="/chat/:otherUserId" element={<Chat />} />
            <Route path="/owner" element={<Layout />}>
              <Route index element={<Dashboard />} />
              <Route path="add-items" element={<AddItem />} />
              <Route path="edit-item/:id" element={<EditItem />} />
              <Route path="manage-items" element={<ManageItems />} />
              <Route path="manage-bookings" element={<ManageBookings />} />
            </Route>
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      {!isOwnerPath && <Footer />}
    </>
  );
};

export default App;
