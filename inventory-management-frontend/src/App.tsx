import "./index.css";

import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/Login";

import Dashboard from "./pages/Dashboard";
import Items from "./pages/Item/Items";
import CreateItem from "./pages/Item/CreateItem";
import EditItem from "./pages/Item/EditItem";
import Batches from "./pages/Batch/Batches";
import CreateBatch from "./pages/Batch/CreateBatch";
import EditBatch from "./pages/Batch/EditBatch";
import Suppliers from "./pages/Supplier/Supplier";
import CreateSupplier from "./pages/Supplier/CreateSupplier";
import EditSupplier from "./pages/Supplier/EditSupplier";
import Team from "./pages/Team";
import ForgotPassword from "./pages/ForgotPassword";
import SetPassword from "./pages/SetPassword";
import Account from "./pages/Account";

function App() {
  return (
    <Router>
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<SetPassword mode="reset" />} />
        <Route path="/accept-invite" element={<SetPassword mode="invite" />} />

        {/* Protected routes (any logged-in user) */}
        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/inventory" element={<Navigate to="/" replace />} />
            
            <Route path="/items" element={<Items />} />
            <Route path="/batches" element={<Batches />} />
            <Route path="/batches/create" element={<CreateBatch />} />
            <Route path="/batches/edit/:id" element={<EditBatch />} />
            <Route path="/suppliers" element={<Suppliers />} />

            <Route path="/account" element={<Account />} />

            {/* Owner and Admin only */}
            <Route element={<ProtectedRoute allow={["Owner", "Admin"]} />}>
              <Route path="/items/create" element={<CreateItem />} />
              <Route path="/items/edit/:id" element={<EditItem />} />

              <Route path="/suppliers/create" element={<CreateSupplier />} />
              <Route path="/suppliers/edit/:id" element={<EditSupplier />} />

              <Route path="/team" element={<Team />} />
            </Route>
          </Route>
        </Route>

        {/* Unknown route */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;