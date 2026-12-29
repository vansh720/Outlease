import { useNavigate } from "react-router-dom";
import ItemGrid from "../components/ItemGrid";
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
    <div className="page min-h-[70vh] py-10 sm:py-14">
      <h1 className="page-title mb-8">Wishlist</h1>
      {items.length === 0 ? (
        <Notice
          title="Nothing saved yet"
          text="Tap the heart on an item to keep it here."
          action="Browse items"
          onAction={() => navigate("/all-items")}
        />
      ) : (
        <ItemGrid items={items} />
      )}
    </div>
  );
};

export default Wishlist;
