import { useState } from "react";
import toast from "react-hot-toast";
import { Link, useNavigate } from "react-router-dom";
import Loading from "../../components/Loading";
import Notice from "../../components/Notice";
import Title from "../../components/owner/Title";
import { useFetch } from "../../hooks/useFetch";
import api from "../../services/api";
import { formatMoney } from "../../utils/format";

const ManageItems = () => {
  const navigate = useNavigate();
  const { data, error, loading, reload } = useFetch("/api/owner/items");
  const [busyId, setBusyId] = useState(null);

  const run = async (url, itemId) => {
    setBusyId(itemId);
    try {
      const response = await api.post(url, { itemId });
      toast.success(response.data.message);
    } catch (requestError) {
      toast.error(requestError.message);
    } finally {
      setBusyId(null);
      reload();
    }
  };
  const deleteItem = (item) => {
    if (window.confirm(`Delete "${item.itemName}"?`)) run("/api/owner/delete-item", item._id);
  };

  if (loading) return <Loading />;
  if (!data) return <Notice title={error} action="Try again" onAction={reload} />;
  return (
    <div className="px-4 py-10 md:px-10">
      <Title title="Manage Items" subTitle="Edit your items, hide them for a while, or remove them" />
      {data.items.length === 0 ? (
        <Notice title="No items yet" action="Add an item" onAction={() => navigate("/owner/add-items")} />
      ) : (
        <ul className="max-w-3xl rounded-md border border-borderColor divide-y mt-6 text-sm text-gray-500">
          {data.items.map((item) => (
            <li key={item._id} className="p-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              <img src={item.image} alt="" className="h-12 w-12 rounded-md object-cover" />
              <div className="flex-1 min-w-[8rem]">
                <Link to={`/item/${item._id}`} className="font-medium text-gray-800 hover:text-teal-600">
                  {item.itemName}
                </Link>
                <p className="text-xs">
                  {item.category} • {formatMoney(item.pricePerMonth)}/month
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold ${item.isAvailable ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}
              >
                {item.isAvailable ? "Listed" : "Hidden"}
              </span>
              <div className="flex gap-3 font-semibold">
                <Link to={`/owner/edit-item/${item._id}`} className="text-teal-600 hover:underline">
                  Edit
                </Link>
                <button
                  disabled={busyId === item._id}
                  onClick={() => run("/api/owner/toggle-item", item._id)}
                  className="text-gray-600 hover:underline disabled:opacity-50"
                >
                  {item.isAvailable ? "Hide" : "List"}
                </button>
                <button
                  disabled={busyId === item._id}
                  onClick={() => deleteItem(item)}
                  className="text-red-600 hover:underline disabled:opacity-50"
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default ManageItems;
