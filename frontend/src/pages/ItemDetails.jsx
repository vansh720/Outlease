import { ArrowLeft, MapPin, MessageCircle } from "lucide-react";
import { useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import Avatar from "../components/Avatar";
import BookingPanel from "../components/BookingPanel";
import ItemReviews from "../components/ItemReviews";
import Loading from "../components/Loading";
import Notice from "../components/Notice";
import Rating from "../components/Rating";
import WishlistButton from "../components/WishlistButton";
import { useAppContext } from "../context/useAppContext";
import { usePlace } from "../context/usePlace";
import { useFetch } from "../hooks/useFetch";
import { distanceKm, formatDistance } from "../utils/distance";
import { formatMoney } from "../utils/format";

const Gallery = ({ item }) => {
  const photos = item.images.length ? item.images : [item.image];
  const [selected, setSelected] = useState(0);
  return (
    <div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-canvas sm:aspect-[16/10]">
        <img
          key={selected}
          src={photos[selected]}
          alt={item.itemName}
          className="h-full w-full animate-rise object-cover"
        />
        <WishlistButton itemId={item._id} className="absolute right-4 top-4" />
      </div>
      {photos.length > 1 && (
        <div className="-mx-1 mt-3 flex gap-3 overflow-x-auto p-1">
          {photos.map((photo, index) => (
            <button
              key={photo}
              onClick={() => setSelected(index)}
              aria-label={`Photo ${index + 1}`}
              aria-pressed={index === selected}
              className="h-16 w-20 shrink-0 overflow-hidden rounded-xl opacity-70 ring-offset-2 transition-opacity hover:opacity-100 aria-pressed:opacity-100 aria-pressed:ring-2 aria-pressed:ring-ink sm:h-20 sm:w-28"
            >
              <img src={photo} alt="" className="h-full w-full object-cover" />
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
  const { place } = usePlace();
  const { data, error, loading } = useFetch(`/api/items/${id}`);

  if (loading) return <Loading />;
  if (!data) return <Notice title={error} action="Browse items" onAction={() => navigate("/all-items")} />;
  const { item } = data;

  // "default" means this is the first page of the visit, so there is nothing to go back to
  const goBack = () => (location.key === "default" ? navigate("/all-items") : navigate(-1));
  const openChat = () =>
    user ? navigate(`/chat/${item.owner._id}?item=${item._id}`) : setShowLogin(true);

  const facts = [
    ["Category", item.category],
    ["Brand", item.brand],
    ["Model", item.model],
    ["Year", item.year],
  ];

  return (
    <div className="page pb-24 pt-6">
      <button
        onClick={goBack}
        className="-ml-2 mb-4 flex min-h-[44px] items-center gap-2 rounded-lg px-2 text-sm font-medium text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_24rem] lg:gap-14">
        <div className="min-w-0">
          <Gallery key={item._id} item={item} />

          <h1 className="mt-8 break-words text-3xl sm:text-[2.5rem] sm:leading-tight">{item.itemName}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
            <Rating average={item.ratingAverage} count={item.ratingCount} />
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4" /> {item.locationName}
              {place && ` · ${formatDistance(distanceKm(place, item))} from ${place.name}`}
            </span>
          </div>

          <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-5 border-y border-line py-6 sm:grid-cols-4">
            {facts.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-sm text-muted">{label}</dt>
                <dd className="mt-0.5 break-words font-semibold">{value}</dd>
              </div>
            ))}
          </dl>

          <section className="mt-8">
            <h2 className="text-xl">About this item</h2>
            <p className="mt-3 max-w-prose whitespace-pre-line break-words leading-relaxed text-muted">
              {item.description}
            </p>
          </section>

          <div className="my-10 flex flex-col gap-4 rounded-2xl bg-canvas p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex min-w-0 items-center gap-4">
              <Avatar user={item.owner} className="h-12 w-12 text-lg" />
              <h3 className="min-w-0 break-words">Owned by {item.owner?.name}</h3>
            </div>
            {item.owner && item.owner._id !== user?._id && (
              <button onClick={openChat} className="btn btn-secondary min-w-0">
                <MessageCircle className="h-4 w-4 shrink-0" />
                <span className="truncate">Message {item.owner.name}</span>
              </button>
            )}
          </div>

          <ItemReviews itemId={item._id} />

          {/* On small screens the booking form is below, so its price and a way to it stay in view */}
          <div className="sticky bottom-0 -mx-4 mt-8 flex items-center justify-between gap-4 border-t border-line bg-white px-4 py-3 sm:-mx-6 sm:px-6 lg:hidden">
            <p className="tabular-nums">
              <span className="text-lg font-semibold">{formatMoney(item.pricePerMonth)}</span>
              <span className="text-sm text-muted"> / month</span>
            </p>
            <a href="#book" className="btn btn-primary px-7">
              Choose dates
            </a>
          </div>
        </div>

        <BookingPanel item={item} />
      </div>
    </div>
  );
};

export default ItemDetails;
