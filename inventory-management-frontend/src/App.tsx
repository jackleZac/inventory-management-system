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
import Register from "./pages/Register";

import Orders from "./pages/Orders";
import Inventory from "./pages/Inventory";
import Items from "./pages/Items";
import CreateItem from "./pages/CreateItem";
import EditItem from "./pages/EditItem";
import Batches from "./pages/Batches";
import CreateBatch from "./pages/CreateBatch";
import EditBatch from "./pages/EditBatch";
import Suppliers from "./pages/Supplier";
import CreateSupplier from "./pages/CreateSupplier";
import EditSupplier from "./pages/EditSupplier";

function App() {
  return (
    <Router>
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Protected routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route path="/" element={<Orders />} />

            <Route path="/inventory" element={<Inventory />} />

            <Route path="/items" element={<Items />} />
            <Route path="/items/create" element={<CreateItem />} />
            <Route path="/items/edit/:id" element={<EditItem />} />

            <Route path="/batches" element={<Batches />} />
            <Route path="/batches/create" element={<CreateBatch />} />
            <Route path="/batches/edit/:id" element={<EditBatch />} />

            <Route path="/suppliers" element={<Suppliers />} />
            <Route path="/suppliers/create" element={<CreateSupplier />} />
            <Route path="/suppliers/edit/:id" element={<EditSupplier />} />
          </Route>
        </Route>

        {/* Unknown route */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
