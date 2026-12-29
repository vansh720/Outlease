import { useNavigate } from "react-router-dom";
import ItemCard from "../components/ItemCard";
import Loading from "../components/Loading";
import Notice from "../components/Notice";
import { useAppContext } from "../context/useAppContext";
import { useFetch } from "../hooks/useFetch";

const Wishlist = () => {
  const { user } = useAppContext();
  const navigate = useNavigate();
  const { data, error, loading, reload } = useFetch("/api/user/wishlist");
  if (loading) return <Loading />;
  if (!data) return <Notice title={error} action="Try again" onAction={reload} />;

  // Filtering here removes a card as soon as its heart is switched off
  const items = data.items.filter((item) => user.wishlist.includes(item._id));
  return (
    <div className="min-h-[70vh] bg-gray-50 px-6 py-10">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Wishlist</h1>
        {items.length === 0 ? (
          <Notice
            title="Nothing saved yet"
            text="Tap the heart on an item to keep it here."
            action="Browse items"
            onAction={() => navigate("/all-items")}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {items.map((item) => (
              <ItemCard key={item._id} item={item} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Wishlist;
