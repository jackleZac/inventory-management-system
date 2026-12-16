import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

declare global {
  interface ImportMetaEnv {
    readonly VITE_SERVER_URL: string;
  }
}

type Supplier = {
  name: string;
};

type Item = {
  name: string;
  supplier: Supplier;
};

type Batch = {
  id: string;
  itemId: string;
  item: Item;
  batchNumber?: string | null;
  initialQuantity: number;
  currentQuantity: number;
  expiryDate?: string | null;
  receivedDate: string;
  isUsed: boolean;
};

const NEAR_EXPIRY_DAYS = 7;

type SortKey = "received" | "expiry";

function getExpiryStatus(b: Batch): "expired" | "near" | "ok" {
  // Ignore batches with no expiry, already used, or empty
  if (!b.expiryDate || b.isUsed || b.currentQuantity <= 0) return "ok";

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const soon = new Date(today);
  soon.setDate(soon.getDate() + NEAR_EXPIRY_DAYS);

  const expiry = new Date(b.expiryDate);
  expiry.setHours(0, 0, 0, 0);

  if (expiry < today) return "expired";
  if (expiry <= soon) return "near";
  return "ok";
}

function Batches() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("received");

  const SERVER_URL = import.meta.env.VITE_SERVER_URL;
  const navigate = useNavigate();

  useEffect(() => {
    async function fetchBatchesData() {
      try {
        const token = localStorage.getItem("token");

        const response = await fetch(`${SERVER_URL}/api/batches`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error("Failed to fetch batches data");
        }

        const data = await response.json();

        setBatches(data.batches || []);
      } catch (err) {
        console.error(err);
        setError("Failed to load batches.");
      } finally {
        setLoading(false);
      }
    }

    fetchBatchesData();
  }, [SERVER_URL]);

  function handleCreate() {
    navigate("/batches/create");
  }

  function handleEdit(id: string) {
    navigate(`/batches/edit/${id}`);
  }

  async function handleDelete(id: string) {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this batch? The record will be removed from database."
    );

    if (!confirmDelete) return;

    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        `${SERVER_URL}/api/batches/${id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to delete batch");
      }

      setBatches((prevBatches) =>
        prevBatches.filter((batch) => batch.id !== id)
      );
    } catch (error) {
      console.error(error);
      alert("Failed to delete batch.");
    }
  }

  const summary = useMemo(() => {
    let expired = 0;
    let nearExpiry = 0;

    for (const b of batches) {
      const status = getExpiryStatus(b);
      if (status === "expired") expired++;
      else if (status === "near") nearExpiry++;
    }

    return { total: batches.length, expired, nearExpiry };
  }, [batches]);

  const visibleBatches = useMemo(() => {
    const q = search.trim().toLowerCase();

    const filtered = q
      ? batches.filter((b) =>
          [b.item.name, b.item.supplier.name, b.batchNumber ?? ""]
            .some((v) => v.toLowerCase().includes(q))
        )
      : batches;

    return [...filtered].sort((a, b) => {
      if (sortBy === "expiry") {
        // Soonest expiry first; batches without an expiry date go last
        if (!a.expiryDate && !b.expiryDate) return 0;
        if (!a.expiryDate) return 1;
        if (!b.expiryDate) return -1;
        return (
          new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime()
        );
      }
      // Default: most recently received first
      return (
        new Date(b.receivedDate).getTime() - new Date(a.receivedDate).getTime()
      );
    });
  }, [batches, search, sortBy]);

  if (loading) {
    return (
      <div className="p-6">
        <p className="text-gray-600">Loading batches...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <p className="text-red-600">{error}</p>
      </div>
    );
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">
        Batches
      </h1>
      <p className="text-gray-500 mb-6">
        Track received stock and keep an eye on expiry dates.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="border rounded-lg p-4 bg-white">
          <p className="text-sm text-gray-500">Total Batches</p>
          <p className="text-2xl font-bold">{summary.total}</p>
        </div>

        <div className="border rounded-lg p-4 bg-red-50 border-red-200">
          <p className="text-sm text-red-700">Expired (in stock)</p>
          <p className="text-2xl font-bold text-red-700">{summary.expired}</p>
        </div>

        <div className="border rounded-lg p-4 bg-yellow-50 border-yellow-200">
          <p className="text-sm text-yellow-700">
            Expiring within {NEAR_EXPIRY_DAYS} days
          </p>
          <p className="text-2xl font-bold text-yellow-700">
            {summary.nearExpiry}
          </p>
        </div>
      </div>

    <div className="flex flex-wrap items-center gap-3 my-6">
      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search by item, supplier or batch number..."
        className="flex-1 min-w-[220px] border rounded-full px-4 py-2"
      />

      <select
        value={sortBy}
        onChange={(e) => setSortBy(e.target.value as SortKey)}
        className="border rounded-full px-4 py-2 bg-white"
      >
        <option value="received">Sort by received date</option>
        <option value="expiry">Sort by expiry date</option>
      </select>

      <button
        onClick={handleCreate}
        className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-full"
      >
        Add
      </button>
    </div>

      <div className="overflow-x-auto">
        <table className="min-w-full border border-gray-300">
          <thead className="bg-gray-100">
            <tr>
              <th className="border px-4 py-2 text-left">Item</th>
              <th className="border px-4 py-2">Supplier</th>
              <th className="border px-4 py-2">Batch Number</th>
              <th className="border px-4 py-2">Initial Quantity</th>
              <th className="border px-4 py-2">Current Quantity</th>
              <th className="border px-4 py-2">Expiry Date</th>
              <th className="border px-4 py-2">Received Date</th>
              <th className="border px-4 py-2">Actions</th>
            </tr>
          </thead>

          <tbody>
            {visibleBatches.length > 0 ? (
              visibleBatches.map((batch) => {
                const status = getExpiryStatus(batch);

                return (
                  <tr key={batch.id} className="text-center">
                    <td className="border px-4 py-2">
                      <div className="flex justify-items-start gap-2">
                        {batch.item.name}
                        {status !== "ok" && (
                          <span
                            title={
                              status === "expired"
                                ? "Expired"
                                : `Expiring within ${NEAR_EXPIRY_DAYS} days`
                            }
                            className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold text-white ${
                              status === "expired" ? "bg-red-500" : "bg-yellow-500"
                            }`}
                          >
                            !
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="border px-4 py-2">
                      {batch.item.supplier.name}
                    </td>

                    <td className="border px-4 py-2">
                      {batch.batchNumber ?? "N/A"}
                    </td>

                    <td className="border px-4 py-2">
                      {batch.initialQuantity}
                    </td>

                    <td className="border px-4 py-2">
                      {batch.currentQuantity}
                    </td>

                    <td className="border px-4 py-2">
                      {batch.expiryDate
                        ? new Date(batch.expiryDate).toLocaleDateString()
                        : "N/A"}
                    </td>

                    <td className="border px-4 py-2">
                      {batch.receivedDate
                        ? new Date(batch.receivedDate).toLocaleDateString()
                        : "N/A"}
                    </td>

                    <td className="border px-4 py-2">
                      <div className="flex justify-center gap-2">
                        <button
                          onClick={() => handleEdit(batch.id)}
                          className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded"
                        >
                          Edit
                        </button>

                        <button
                          onClick={() => handleDelete(batch.id)}
                          className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={8} className="border px-4 py-4 text-center text-gray-500">
                      {batches.length > 0
                        ? "No batches match your search."
                        : "No batches found."}
                    </td>
                  </tr>
                )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Batches;
