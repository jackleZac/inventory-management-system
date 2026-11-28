import { useEffect, useState } from "react";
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
};

function Items() {
  const [items, setItems] = useState<ItemCatalog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
      <h1 className="text-2xl font-bold mb-6">
        Item Catalog
      </h1>

      <div className="flex flex-row-reverse">
        <button
          onClick={handleCreate}
          className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 my-6 rounded"
        >
          Add
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full border border-gray-300">
          <thead className="bg-gray-100">
            <tr>
              <th className="border px-4 py-2">Name</th>
              <th className="border px-4 py-2">Supplier</th>
              <th className="border px-4 py-2">Unit</th>
              <th className="border px-4 py-2">Threshold</th>
              <th className="border px-4 py-2">Perishable</th>
              <th className="border px-4 py-2">Actions</th>
            </tr>
          </thead>

          <tbody>
            {items.length > 0 ? (
              items.map((item) => (
                <tr key={item.id} className="text-center">
                  <td className="border px-4 py-2">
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
                <td
                  colSpan={6}
                  className="border px-4 py-4 text-center text-gray-500"
                >
                  No items found.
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
