import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { selectCanManage } from "../../redux/auth/AuthSlice";

declare global {
  interface ImportMetaEnv {
    readonly VITE_SERVER_URL: string;
  }
}

type Supplier = {
  id: string;
  name: string;
};

function CreateItem() {
  const navigate = useNavigate();

  const SERVER_URL = import.meta.env.VITE_SERVER_URL;

  const [suppliers, setSuppliers] = useState<Supplier[]>([]);

  const [name, setName] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [unit, setUnit] = useState("");
  const [isPerishable, setIsPerishable] = useState(false);
  const [threshold, setThreshold] = useState<number | "">("");

  const [loading, setLoading] = useState(true);

  const canManage = Boolean(useSelector(selectCanManage));
  
  useEffect(() => {
    async function fetchSuppliers() {
      try {
        const token = localStorage.getItem("token");

        const response = await fetch(
          `${SERVER_URL}/api/suppliers`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch suppliers");
        }

        const data = await response.json();

        setSuppliers(data.suppliers || []);
      } catch (error) {
        console.error(error);
        alert("Failed to load suppliers.");
      } finally {
        setLoading(false);
      }
    }

    fetchSuppliers();
  }, [SERVER_URL]);

  async function handleSubmit(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        `${SERVER_URL}/api/items`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name,
            supplierId,
            unit,
            isPerishable,
            threshold: threshold === "" ? null : threshold,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to create item");
      }

      alert("Item created successfully");

      navigate("/items");
    } catch (error) {
      console.error(error);
      alert("Failed to create item.");
    }
  }

  if (loading) {
    return (
      <div className="p-6">
        <p>Loading suppliers...</p>
      </div>
    );
  }

  const isFormValid =
    name.trim() !== "" &&
    supplierId !== "" &&
    unit.trim() !== "";

  return (
    <div className="p-6 max-w-3xl">
      <button
        type="button"
        onClick={() => navigate("/items")}
        className="font-medium"
      >
        ← Back
      </button>

      <h1 className="text-2xl font-bold mt-12 mb-1">Create Item</h1>
      <p className="text-gray-500 mb-6">
        Add a new item to your catalog and set its low stock threshold.
      </p>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Item Name */}
          <div>
            <label className="block mb-1 font-medium">Item Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full border rounded-lg px-4 py-2"
            />
          </div>

          {/* Supplier */}
          <div>
            <label className="block mb-1 font-medium">Supplier</label>
            <select
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              required
              className="w-full border rounded-lg px-4 py-2"
            >
              <option value="">Select Supplier</option>
              {suppliers.map((supplier) => (
                <option key={supplier.id} value={supplier.id}>
                  {supplier.name}
                </option>
              ))}
            </select>
          </div>

          {/* Unit */}
          <div>
            <label className="block mb-1 font-medium">Unit</label>
            <input
              type="text"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              required
              className="w-full border rounded-lg px-4 py-2"
            />
          </div>

          {/* Threshold */}
          <div>
            <label className="block mb-1 font-medium">Low Stock Threshold</label>
            <input
              type="number"
              min="0"
              value={threshold}
              onChange={(e) =>
                setThreshold(e.target.value === "" ? "" : Number(e.target.value))
              }
              className="w-full border rounded-lg px-4 py-2"
            />
          </div>

          {/* Perishable */}
          <div className="flex items-center gap-3 md:col-span-2">
            <input
              type="checkbox"
              checked={isPerishable}
              onChange={(e) => setIsPerishable(e.target.checked)}
            />
            <label className="font-medium">Perishable Item</label>
          </div>
        </div>

        {/* Buttons */}
        {canManage && (
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={!isFormValid}
              className="bg-[#6F4E37] hover:bg-[#5c3f2d] text-white px-6 py-2 rounded-lg"
            >
              Create Item
            </button>

            <button
              type="button"
              onClick={() => navigate("/items")}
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

export default CreateItem;

