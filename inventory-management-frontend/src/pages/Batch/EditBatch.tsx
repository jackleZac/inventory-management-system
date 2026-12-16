import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { selectCanManage } from "../../redux/auth/AuthSlice";

declare global {
  interface ImportMetaEnv {
    readonly VITE_SERVER_URL: string;
  }
}

type Batch = {
  id: string;
  itemId: string;
  item: {
    id: string;
    name: string;
  };
  batchNumber?: string | null;
  initialQuantity: number;
  currentQuantity: number;
  expiryDate?: string | null;
  receivedDate: string;
  isUsed: boolean;
};

function EditBatch() {
  const { id } = useParams();
  const navigate = useNavigate();

  const SERVER_URL = import.meta.env.VITE_SERVER_URL;

  const [loading, setLoading] = useState(true);

  const [itemId, setItemId] = useState("");
  const [itemName, setItemName] = useState("");
  const [batchNumber, setBatchNumber] = useState("");
  const [initialQuantity, setInitialQuantity] = useState(0);
  const [currentQuantity, setCurrentQuantity] = useState(0);
  const [expiryDate, setExpiryDate] = useState("");
  const [receivedDate, setReceivedDate] = useState("");
  const [isUsed, setIsUsed] = useState(false);

  const canManage = useSelector(selectCanManage);
  
  useEffect(() => {
    async function fetchBatch() {
      try {
        const token = localStorage.getItem("token");

        const response = await fetch(
          `${SERVER_URL}/api/batches/${id}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch batch");
        }

        const data = await response.json();

        const batch: Batch = data.batch;

        setItemId(batch.itemId);
        setItemName(batch.item.name);
        setBatchNumber(batch.batchNumber ?? "");
        setInitialQuantity(batch.initialQuantity);
        setCurrentQuantity(batch.currentQuantity);

        setExpiryDate(
          batch.expiryDate
            ? batch.expiryDate.split("T")[0]
            : ""
        );

        setReceivedDate(
          batch.receivedDate
            ? batch.receivedDate.split("T")[0]
            : ""
        );

        setIsUsed(batch.isUsed);
      } catch (error) {
        console.error(error);
        alert("Failed to load batch.");
      } finally {
        setLoading(false);
      }
    }

    if (id) {
      fetchBatch();
    }
  }, [id, SERVER_URL]);

  async function handleSubmit(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        `${SERVER_URL}/api/batches/${id}`,
        {
          method: "PUT",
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
            isUsed,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to update batch");
      }

      alert("Batch updated successfully.");

      navigate("/batches");
    } catch (error) {
      console.error(error);
      alert("Failed to update batch.");
    }
  }

  if (loading) {
    return (
      <div className="p-6">
        <p>Loading batch...</p>
      </div>
    );
  }

  const isFormValid = receivedDate !== "";

  return (
    <div className="p-6 max-w-3xl">
      <button
        type="button"
        onClick={() => navigate("/batches")}
        className="font-medium"
      >
        ← Back
      </button>

      <h1 className="text-2xl font-bold mt-12 mb-1">Edit Batch</h1>
      <p className="text-gray-500 mb-6">
        Update quantities and dates, or mark the batch as fully used.
      </p>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Item (Read Only) */}
          <div>
            <label className="block mb-1 font-medium">Item</label>
            <input
              type="text"
              value={itemName}
              disabled
              className="w-full border rounded-lg px-4 py-2 bg-gray-100 cursor-not-allowed"
            />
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
              min="0"
              step="0.001"
              value={initialQuantity}
              onChange={(e) =>
                setInitialQuantity(e.target.value === "" ? 0 : Number(e.target.value))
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
              min="0"
              step="0.001"
              value={currentQuantity}
              onChange={(e) =>
                setCurrentQuantity(e.target.value === "" ? 0 : Number(e.target.value))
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

          {/* Is Used */}
          <div className="flex items-center gap-3 md:col-span-2">
            <input
              type="checkbox"
              checked={isUsed}
              onChange={(e) => setIsUsed(e.target.checked)}
            />
            <label className="font-medium">Batch Fully Used</label>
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
              Update Batch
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

export default EditBatch;
