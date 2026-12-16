import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { selectCanManage } from "../../redux/auth/AuthSlice";

declare global {
  interface ImportMetaEnv {
    readonly VITE_SERVER_URL: string;
  }
}

type Supplier = {
  id: string;
  name: string;
  phoneNumber: string;
  email?: string | null;
};

function EditSupplier() {
  const { id } = useParams();

  const navigate = useNavigate();

  const SERVER_URL = import.meta.env.VITE_SERVER_URL;

  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [email, setEmail] = useState("");

  const canManage = useSelector(selectCanManage);
  
  useEffect(() => {
    async function fetchSupplier() {
      try {
        const token = localStorage.getItem("token");

        const response = await fetch(
          `${SERVER_URL}/api/suppliers/${id}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch supplier");
        }

        const data = await response.json();

        const supplier: Supplier = data.supplier;

        setName(supplier.name);
        setPhoneNumber(supplier.phoneNumber);
        setEmail(supplier.email ?? "");
      } catch (error) {
        console.error(error);
        alert("Failed to load supplier.");
      } finally {
        setLoading(false);
      }
    }

    fetchSupplier();
  }, [id]);

  async function handleSubmit(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        `${SERVER_URL}/api/suppliers/${id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name,
            phoneNumber,
            email,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to update supplier");
      }

      alert("Supplier updated successfully.");

      navigate("/suppliers");
    } catch (error) {
      console.error(error);
      alert("Failed to update supplier.");
    }
  }

  if (loading) {
    return (
      <div className="p-6">
        <p>Loading supplier...</p>
      </div>
    );
  }

  const isFormValid = name.trim() !== "" && phoneNumber.trim() !== "";

  return (
    <div className="p-6 max-w-3xl">
      <button
        type="button"
        onClick={() => navigate("/suppliers")}
        className="font-medium"
      >
        ← Back
      </button>

      <h1 className="text-2xl font-bold mt-12 mb-1">
        Edit Supplier
      </h1>
      <p className="text-gray-500 mb-6">
        Update the supplier's contact details.
      </p>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Supplier Name */}
          <div>
            <label className="block mb-1 font-medium">
              Supplier Name
            </label>

            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full border rounded-lg px-4 py-2"
            />
          </div>

          {/* Phone Number */}
          <div>
            <label className="block mb-1 font-medium">
              Phone Number
            </label>

            <input
              type="text"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              required
              className="w-full border rounded-lg px-4 py-2"
            />
          </div>

          {/* Email */}
          <div>
            <label className="block mb-1 font-medium">
              Email
            </label>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border rounded-lg px-4 py-2"
            />
          </div>
        </div>

        {/* Buttons */}
        {canManage && (
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={!isFormValid}
              className="
                bg-[#6F4E37]
                hover:bg-[#5c3f2d]
                text-white
                px-6
                py-2
                rounded-lg
              "
            >
              Update Supplier
            </button>

            <button
              type="button"
              onClick={() => navigate("/suppliers")}
              className="border border-gray-300 px-6 py-2 rounded-lg hover:bg-gray-100 transition"
            >
              Cancel
            </button>
          </div>
        )}
      </form>
    </div>
  );
}

export default EditSupplier;
