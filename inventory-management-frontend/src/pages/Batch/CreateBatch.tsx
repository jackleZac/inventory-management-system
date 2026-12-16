import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { selectCanManage } from "../../redux/auth/AuthSlice";

declare global {
  interface ImportMetaEnv {
    readonly VITE_SERVER_URL: string;
  }
}

type Item = {
  id: string;
  name: string;
};

function CreateBatch() {
  const navigate = useNavigate();

  const SERVER_URL = import.meta.env.VITE_SERVER_URL;

  const [items, setItems] = useState<Item[]>([]);

  const [itemId, setItemId] = useState("");
  const [batchNumber, setBatchNumber] = useState("");
  const [initialQuantity, setInitialQuantity] = useState<number | "">("");
  const [currentQuantity, setCurrentQuantity] = useState<number | "">("");
  const [expiryDate, setExpiryDate] = useState("");
  const [receivedDate, setReceivedDate] = useState("");

  const [loading, setLoading] = useState(true);

  const canManage = useSelector(selectCanManage);

  useEffect(() => {
    async function fetchItems() {
      try {
        const token = localStorage.getItem("token");

        const response = await fetch(
          `${SERVER_URL}/api/items`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch items");
        }

        const data = await response.json();

        setItems(data);
      } catch (error) {
        console.error(error);
        alert("Failed to load items.");
      } finally {
        setLoading(false);
      }
    }

    fetchItems();
  }, [SERVER_URL]);

  async function handleSubmit(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        `${SERVER_URL}/api/batches`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            itemId,
            batchNumber,
            initialQuantity,
            currentQuantity,
            expiryDate: expiryDate || null,
            receivedDate,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to create batch");
      }

      alert("Batch created successfully");

      navigate("/batches");
    } catch (error) {
      console.error(error);
      alert(
        error instanceof Error
          ? error.message
          : "Failed to create batch."
      );
    }
  }

  if (loading) {
    return (
      <div className="p-6">
        <p>Loading items...</p>
      </div>
    );
  }

  const isFormValid =
    itemId !== "" &&
    initialQuantity !== "" &&
    currentQuantity !== "" &&
    receivedDate !== "";

  return (
    <div className="p-6 max-w-3xl">
      <button
        type="button"
        onClick={() => navigate("/batches")}
        className="font-medium"
      >
        ← Back
      </button>

      <h1 className="text-2xl font-bold mt-12 mb-1">Create Batch</h1>
      <p className="text-gray-500 mb-6">
        Record a new delivery of stock for an item.
      </p>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Item */}
          <div>
            <label className="block mb-1 font-medium">Item</label>
            <select
              value={itemId}
              onChange={(e) => setItemId(e.target.value)}
              required
              className="w-full border rounded-lg px-4 py-2"
            >
              <option value="">Select Item</option>
              {items.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          {/* Batch Number */}
          <div>
            <label className="block mb-1 font-medium">Batch Number</label>
            <input
              type="text"
              value={batchNumber}
              onChange={(e) => setBatchNumber(e.target.value)}
              className="w-full border rounded-lg px-4 py-2"
            />
          </div>

          {/* Initial Quantity */}
          <div>
            <label className="block mb-1 font-medium">Initial Quantity</label>
            <input
              type="number"
              step="0.001"
              min="0"
              value={initialQuantity}
              onChange={(e) =>
                setInitialQuantity(e.target.value === "" ? "" : Number(e.target.value))
              }
              required
              className="w-full border rounded-lg px-4 py-2"
            />
          </div>

          {/* Current Quantity */}
          <div>
            <label className="block mb-1 font-medium">Current Quantity</label>
            <input
              type="number"
              step="0.001"
              min="0"
              value={currentQuantity}
              onChange={(e) =>
                setCurrentQuantity(e.target.value === "" ? "" : Number(e.target.value))
              }
              required
              className="w-full border rounded-lg px-4 py-2"
            />
          </div>

          {/* Expiry Date */}
          <div>
            <label className="block mb-1 font-medium">Expiry Date</label>
            <input
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="w-full border rounded-lg px-4 py-2"
            />
          </div>

          {/* Received Date */}
          <div>
            <label className="block mb-1 font-medium">Received Date</label>
            <input
              type="date"
              value={receivedDate}
              onChange={(e) => setReceivedDate(e.target.value)}
              required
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
              className="bg-[#6F4E37] hover:bg-[#5c3f2d] text-white px-6 py-2 rounded-lg disabled:opacity-50"
            >
              Create Batch
            </button>

            <button
              type="button"
              onClick={() => navigate("/batches")}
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

export default CreateBatch;
