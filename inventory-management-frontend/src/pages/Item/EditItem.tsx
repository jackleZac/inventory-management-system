import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { selectCanManage } from "../../redux/auth/AuthSlice";
import { useSelector } from "react-redux";

declare global {
  interface ImportMetaEnv {
    readonly VITE_SERVER_URL: string;
  }
}

type Item = {
  id: string;
  name: string;
  supplierId: string;
  supplierName: string;
  unit: string;
  isPerishable: boolean;
  threshold?: number | null;
  isDeleted: boolean;
};

function EditItem() {
  const { id } = useParams();
  const navigate = useNavigate();

  const SERVER_URL = import.meta.env.VITE_SERVER_URL;

  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [supplierName, setSupplierName] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [unit, setUnit] = useState("");
  const [isPerishable, setIsPerishable] = useState(false);
  const [threshold, setThreshold] = useState<number | "">("");

  const canManage = useSelector(selectCanManage);

  useEffect(() => {
    async function fetchItem() {
      try {
        const token = localStorage.getItem("token");

        const response = await fetch(
          `${SERVER_URL}/api/items/${id}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch item");
        }

        const data = await response.json();

        const item: Item = data.item;

        setName(item.name);
        setSupplierName(item.supplierName);
        setSupplierId(item.supplierId);
        setUnit(item.unit);
        setIsPerishable(item.isPerishable);
        setThreshold(item.threshold ?? "");
      } catch (error) {
        console.error(error);
        alert("Failed to load item.");
      } finally {
        setLoading(false);
      }
    }

    if (id) {
      fetchItem();
    }
  }, [id, SERVER_URL]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        `${SERVER_URL}/api/items/${id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name,
            unit,
            supplierId,
            isPerishable,
            threshold: threshold === "" ? null : threshold,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to update item");
      }

      alert("Item updated successfully.");

      navigate("/items");
    } catch (error) {
      console.error(error);
      alert("Failed to update item.");
    }
  }

  if (loading) {
    return (
      <div className="p-6">
        <p>Loading item...</p>
      </div>
    );
  }

  const isFormValid = name.trim() !== "" && unit.trim() !== "";

  return (
    <div className="p-6 max-w-3xl">
      <button
        type="button"
        onClick={() => navigate("/items")}
        className="font-medium"
      >
        ← Back
      </button>

      <h1 className="text-2xl font-bold mt-12 mb-1">Edit Item</h1>
      <p className="text-gray-500 mb-6">
        Update the item's details. The supplier can't be changed here.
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

          {/* Supplier (Read Only) */}
          <div>
            <label className="block mb-1 font-medium">Supplier</label>
            <input
              type="text"
              value={supplierName}
              disabled
              className="w-full border rounded-lg px-4 py-2 bg-gray-100 cursor-not-allowed"
            />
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
              Update Item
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

export default EditItem;
