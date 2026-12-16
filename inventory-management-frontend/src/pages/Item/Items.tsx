import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

declare global {
  interface ImportMetaEnv {
    readonly VITE_SERVER_URL: string;
  }
}

type ItemCatalog = {
  id: string;
  name: string;
  supplierId: string;
  supplierName: string;
  unit: string;
  threshold?: number | null;
  isPerishable: boolean;
  currentStock: number;
};

function Items() {
  const [items, setItems] = useState<ItemCatalog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const navigate = useNavigate();
  const SERVER_URL = import.meta.env.VITE_SERVER_URL;

  useEffect(() => {
    const controller = new AbortController();

    async function fetchItemsData() {
      try {
        const token = localStorage.getItem("token");

        const response = await fetch(`${SERVER_URL}/api/items`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(
            `Failed to fetch items data (${response.status})`
          );
        }

        const data: ItemCatalog[] = await response.json();

        setItems(data);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        console.error(err);
        setError("Failed to load items.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchItemsData();

    return () => controller.abort();
  }, [SERVER_URL]);

  // Redirect to CreateItem
  function handleCreate() {
    navigate("/items/create");
  }

  // Redirect to EditItem
  function handleEdit(id: string) {
    navigate(`/items/edit/${id}`);
  }

  // Delete item function
  async function handleDelete(id: string) {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this item?"
    );

    if (!confirmDelete) return;

    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        `${SERVER_URL}/api/items/${id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(
          `Failed to delete item (${response.status})`
        );
      }

      setItems((prevItems) =>
        prevItems.filter((item) => item.id !== id)
      );
    } catch (error) {
      console.error(error);
      alert("Failed to delete item.");
    }
  }

  const summary = useMemo(() => {
    let outOfStock = 0;
    let lowStock = 0;

    for (const item of items) {
      if (item.currentStock <= 0) {
        outOfStock++;
      } else if (
        item.threshold != null &&
        item.currentStock <= item.threshold
      ) {
        lowStock++;
      }
    }

    return { total: items.length, outOfStock, lowStock };
  }, [items]);

  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;

    return items.filter((item) =>
      [item.name, item.supplierName, item.unit]
        .some((v) => v.toLowerCase().includes(q))
    );
  }, [items, search]);

  if (loading) {
    return (
      <div className="p-6">
        <p className="text-gray-600">Loading items...</p>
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
      <h1 className="text-2xl font-bold mb-1">Item Catalog</h1>
      <p className="text-gray-500 mb-6">
        Manage your items and monitor stock levels against thresholds.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="border rounded-lg p-4 bg-white">
          <p className="text-sm text-gray-500">Total Items</p>
          <p className="text-2xl font-bold">{summary.total}</p>
        </div>

        <div className="border rounded-lg p-4 bg-yellow-50 border-yellow-200">
          <p className="text-sm text-yellow-700">Low Stock</p>
          <p className="text-2xl font-bold text-yellow-700">
            {summary.lowStock}
          </p>
        </div>

        <div className="border rounded-lg p-4 bg-red-50 border-red-200">
          <p className="text-sm text-red-700">No Active Stock</p>
          <p className="text-2xl font-bold text-red-700">
            {summary.outOfStock}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 my-6">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, supplier or unit..."
          className="flex-1 min-w-[220px] border rounded-full px-4 py-2"
        />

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
              <th className="border px-4 py-2 text-left">Name</th>
              <th className="border px-4 py-2">Supplier</th>
              <th className="border px-4 py-2">Unit</th>
              <th className="border px-4 py-2">Threshold</th>
              <th className="border px-4 py-2">Stock</th>
              <th className="border px-4 py-2">Perishable</th>
              <th className="border px-4 py-2">Actions</th>
            </tr>
          </thead>

          <tbody>
            {visibleItems.length > 0 ? (
              visibleItems.map((item) => (
                <tr key={item.id} className="text-center">
                  <td className="border px-4 py-2 text-left">
                    {item.name}
                  </td>

                  <td className="border px-4 py-2">
                    {item.supplierName}
                  </td>

                  <td className="border px-4 py-2">
                    {item.unit}
                  </td>

                  <td className="border px-4 py-2">
                    {item.threshold ?? "N/A"}
                  </td>

                  <td
                    className={`border px-4 py-2 font-medium ${
                      item.currentStock <= 0
                        ? "text-red-600"
                        : item.threshold != null && item.currentStock <= item.threshold
                        ? "text-yellow-600"
                        : ""
                    }`}
                  >
                    {item.currentStock} {item.unit}
                  </td>

                  <td className="border px-4 py-2">
                    {item.isPerishable ? "Yes" : "No"}
                  </td>

                  <td className="border px-4 py-2">
                    <div className="flex justify-center gap-2">
                      <button
                        onClick={() => handleEdit(item.id)}
                        className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => handleDelete(item.id)}
                        className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7} className="border px-4 py-4 text-center text-gray-500">
                  {visibleItems.length > 0 ? "No items match your search." : "No items found."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Items;
