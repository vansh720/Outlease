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
    <div className="max-w-5xl">
      <Title title="Manage Items" subTitle="Edit your items, hide them for a while, or remove them" />
      {data.items.length === 0 ? (
        <Notice title="No items yet" action="Add an item" onAction={() => navigate("/owner/add-items")} />
      ) : (
        <ul className="card mt-8 divide-y divide-line">
          {data.items.map((item) => (
            <li key={item._id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4 sm:px-5">
              <img src={item.image} alt="" className="h-16 w-20 rounded-xl bg-canvas object-cover" />
              <div className="min-w-[9rem] flex-1">
                <Link to={`/item/${item._id}`} className="font-semibold underline-offset-4 hover:underline">
                  {item.itemName}
                </Link>
                <p className="mt-0.5 text-sm text-muted">
                  {item.category} • {formatMoney(item.pricePerMonth)}/month
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold ${item.isAvailable ? "bg-brand-50 text-brand-700" : "bg-canvas text-muted"}`}
              >
                {item.isAvailable ? "Listed" : "Hidden"}
              </span>
              <div className="flex gap-2">
                <Link to={`/owner/edit-item/${item._id}`} className="btn btn-secondary btn-sm">
                  Edit
                </Link>
                <button
                  disabled={busyId === item._id}
                  onClick={() => run("/api/owner/toggle-item", item._id)}
                  className="btn btn-secondary btn-sm"
                >
                  {item.isAvailable ? "Hide" : "List"}
                </button>
                <button
                  disabled={busyId === item._id}
                  onClick={() => deleteItem(item)}
                  className="btn btn-danger btn-sm"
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
