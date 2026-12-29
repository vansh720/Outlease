import { ArrowLeft, MapPin, MessageSquare } from "lucide-react";
import { useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import BookingPanel from "../components/BookingPanel";
import ItemReviews from "../components/ItemReviews";
import Loading from "../components/Loading";
import Notice from "../components/Notice";
import Rating from "../components/Rating";
import WishlistButton from "../components/WishlistButton";
import { useAppContext } from "../context/useAppContext";
import { useFetch } from "../hooks/useFetch";

const Gallery = ({ item }) => {
  const photos = item.images.length ? item.images : [item.image];
  const [selected, setSelected] = useState(0);
  return (
    <div>
      <div className="h-64 sm:h-96 rounded-2xl overflow-hidden relative shadow-sm">
        <img src={photos[selected]} alt={item.itemName} className="w-full h-full object-cover" />
        <div className="absolute top-4 left-4 bg-white/90 px-3 py-1.5 rounded-lg text-sm font-semibold text-gray-700 shadow-sm">
          {item.category}
        </div>
        <WishlistButton itemId={item._id} className="absolute top-4 right-4" />
      </div>
      {photos.length > 1 && (
        <div className="flex gap-3 mt-3 overflow-x-auto p-1">
          {photos.map((photo, index) => (
            <button
              key={photo}
              onClick={() => setSelected(index)}
              aria-label={`Photo ${index + 1}`}
              className={`w-20 h-16 shrink-0 rounded-lg overflow-hidden ring-2 ${index === selected ? "ring-teal-600" : "ring-transparent"}`}
            >
              <img src={photo} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const ItemDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, setShowLogin } = useAppContext();
  const { data, error, loading } = useFetch(`/api/items/${id}`);

  if (loading) return <Loading />;
  if (!data) return <Notice title={error} action="Browse items" onAction={() => navigate("/all-items")} />;
  const { item } = data;

  // "default" means this is the first page of the visit, so there is nothing to go back to
  const goBack = () => (location.key === "default" ? navigate("/all-items") : navigate(-1));
  const openChat = () =>
    user ? navigate(`/chat/${item.owner._id}?item=${item._id}`) : setShowLogin(true);

  return (
    <div className="bg-gray-50 min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <button
          onClick={goBack}
          className="flex items-center gap-2 text-gray-500 hover:text-teal-600 mb-6 font-medium transition-colors"
        >
          <ArrowLeft className="w-5 h-5" /> Back
        </button>

        <div className="bg-white rounded-3xl p-4 sm:p-6 md:p-8 shadow-sm border border-gray-100 grid grid-cols-1 lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2 space-y-8 min-w-0">
            <Gallery key={item._id} item={item} />

            <div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-4 leading-tight break-words">
                {item.itemName}
              </h1>
              <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 border-b border-gray-100 pb-6">
                <Rating average={item.ratingAverage} count={item.ratingCount} />
                <span>
                  {item.brand} • {item.model} • {item.year}
                </span>
                <span className="flex items-center gap-1">
                  <MapPin className="w-4 h-4 text-gray-400" /> {item.locationName}
                </span>
              </div>
            </div>

            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-3">About this item</h2>
              <p className="text-gray-600 leading-relaxed whitespace-pre-line break-words">{item.description}</p>
            </div>

            <div className="bg-slate-50 p-6 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-teal-100 rounded-full overflow-hidden flex items-center justify-center text-teal-700 font-bold text-xl">
                  {item.owner?.image ? (
                    <img src={item.owner.image} alt="" className="w-full h-full object-cover" />
                  ) : (
                    item.owner?.name?.charAt(0)
                  )}
                </div>
                <h3 className="font-bold text-gray-900">Owned by {item.owner?.name}</h3>
              </div>
              {item.owner && item.owner._id !== user?._id && (
                <button
                  onClick={openChat}
                  className="bg-white border-2 border-teal-100 text-teal-700 px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-teal-50 flex items-center gap-2"
                >
                  <MessageSquare className="w-4 h-4" />
                  Message {item.owner.name}
                </button>
              )}
            </div>

            <ItemReviews itemId={item._id} />
          </div>

          <BookingPanel item={item} />
        </div>
      </div>
    </div>
  );
};

export default ItemDetails;
