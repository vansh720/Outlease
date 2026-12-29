import { Map, Plus, Search, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import EarnBanner from "../components/EarnBanner";
import ItemGrid, { ItemGridSkeleton } from "../components/ItemGrid";
import Notice from "../components/Notice";
import PlaceButton from "../components/PlaceButton";
import PlacePrompt from "../components/PlacePrompt";
import { usePlace } from "../context/usePlace";
import { useFetch } from "../hooks/useFetch";
import { CATEGORIES, RADIUS_KM } from "../utils/constants";

const PHOTOS = [
  ["Photography", "1516035069371-29a1b244cc32", "aspect-[4/3] lg:aspect-[4/5]"],
  ["Camping", "1504280390367-361c6d9f38f4", "aspect-[4/3]"],
  ["Tools", "1504148455328-c376907d081c", "aspect-[4/3]"],
  ["Vehicle", "1485965120184-e220f721d03e", "aspect-[4/3] lg:aspect-[4/5]"],
];

const CategoryPhoto = ({ category, photo, className }) => (
  <Link
    to={`/all-items?category=${encodeURIComponent(category)}`}
    className={`group relative block overflow-hidden rounded-2xl bg-line ${className}`}
  >
    <img
      src={`https://images.unsplash.com/photo-${photo}?auto=format&fit=crop&w=640&q=75`}
      alt=""
      className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
    />
    <span className="absolute bottom-3 left-3 rounded-full bg-white px-3.5 py-1.5 text-sm font-medium">
      {category}
    </span>
  </Link>
);

const MODES = {
  rent: {
    label: "I want to Rent",
    title: "Access what you need, without buying it.",
    text: "From power tools to party supplies. Rent high-quality items from people in your neighborhood for a fraction of the cost.",
  },
  earn: {
    label: "I want to Earn",
    title: "Turn your idle items into extra income.",
    text: "Your unused camera, drill, or camping gear could be making you money. List it securely and start earning today.",
  },
};

const Hero = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState("rent");
  const { title, text } = MODES[mode];

  const handleSearch = (event) => {
    event.preventDefault();
    const search = new FormData(event.currentTarget).get("search").trim();
    navigate(search ? `/all-items?search=${encodeURIComponent(search)}` : "/all-items");
  };

  return (
    <section className="border-b border-line bg-canvas">
      <div className="page grid items-center gap-12 py-12 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:py-20">
        <div className="min-w-0">
          <div className="inline-flex rounded-full border border-line bg-white p-1">
            {Object.entries(MODES).map(([key, { label }]) => (
              <button
                key={key}
                type="button"
                onClick={() => setMode(key)}
                aria-pressed={mode === key}
                className="min-h-[40px] rounded-full px-5 text-sm font-medium text-muted transition-colors hover:text-ink aria-pressed:bg-ink aria-pressed:text-white"
              >
                {label}
              </button>
            ))}
          </div>

          <div key={mode} className="animate-rise">
            <h1 className="mt-7 text-[2.5rem] leading-[1.06] tracking-[-0.03em] sm:text-6xl sm:leading-[1.04]">
              {title}
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">{text}</p>
          </div>

          <div className="mt-9 lg:min-h-[4.5rem]">
            {mode === "rent" ? (
              <form
                onSubmit={handleSearch}
                className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-2 shadow-card sm:flex-row sm:items-center"
              >
                <label className="flex min-w-0 flex-1 items-center gap-3 px-3">
                  <Search className="h-5 w-5 shrink-0 text-muted" />
                  <input
                    type="search"
                    name="search"
                    aria-label="Search items"
                    placeholder="What are you looking for?"
                    className="h-12 w-full min-w-0 bg-transparent outline-none placeholder:text-muted/80"
                  />
                </label>
                <PlaceButton className="h-12 border-t border-line px-3 text-sm font-medium sm:h-9 sm:border-l sm:border-t-0 sm:pl-4" />
                <button type="submit" className="btn btn-primary h-12 px-6">
                  Search
                </button>
              </form>
            ) : (
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link to="/owner/add-items" className="btn btn-primary h-12 px-6">
                  <Plus className="h-4 w-4" /> Start Earning Now
                </Link>
                <Link to="/owner" className="btn btn-secondary h-12 px-6">
                  Estimate Earnings
                </Link>
              </div>
            )}
          </div>

          <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
            {["Verified Users", "Insured Rentals"].map((claim) => (
              <li key={claim} className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-brand-600" /> {claim}
              </li>
            ))}
          </ul>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {[PHOTOS.slice(0, 2), PHOTOS.slice(2)].map((column, index) => (
            <div key={index} className="space-y-4">
              {column.map(([category, photo, className]) => (
                <CategoryPhoto key={category} category={category} photo={photo} className={className} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

const STEPS = [
  ["Find & Request", "Browse local items, check availability, and send a rental request to the owner."],
  ["Verify & Pay", "Securely pay through our platform. All users and transactions are verified."],
  ["Use & Return", "Pick up the item, use it for your specified time, and return it safely."],
];

const HowItWorks = () => (
  <section className="page py-24">
    <h2 className="text-3xl sm:text-4xl">How Outlease works</h2>
    <p className="mt-3 max-w-xl text-lg text-muted">
      A safe, simple, and sustainable way to access the things you need without buying them.
    </p>
    <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
      {STEPS.map(([title, text], index) => (
        <li key={title} className="border-t-2 border-ink pt-5">
          <span className="text-sm font-semibold text-brand-600">Step {index + 1}</span>
          <h3 className="mt-2 text-xl">{title}</h3>
          <p className="mt-2 leading-relaxed text-muted">{text}</p>
        </li>
      ))}
    </ol>
  </section>
);

const NearbyItems = () => {
  const { place } = usePlace();
  const [category, setCategory] = useState("");
  const { data, error, loading, reload } = useFetch(
    place &&
      `/api/items?${new URLSearchParams({ lat: place.lat, lng: place.lng, limit: 8, sort: "latest", ...(category && { category }) })}`,
  );

  if (!place) return <PlacePrompt />;
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <h2 className="text-3xl sm:text-4xl">Newest items</h2>
          <PlaceButton className="mt-2 min-h-[32px] text-muted hover:text-ink" />
        </div>
        <Link to="/map" className="btn btn-secondary">
          <Map className="h-4 w-4" /> View Map
        </Link>
      </div>

      <div className="-mx-4 mb-8 mt-6 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {["", ...CATEGORIES].map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => setCategory(name)}
            aria-pressed={category === name}
            className="chip shrink-0"
          >
            {name || "All Items"}
          </button>
        ))}
      </div>

      {loading ? (
        <ItemGridSkeleton />
      ) : !data ? (
        <Notice title={error} action="Try again" onAction={reload} />
      ) : data.items.length === 0 ? (
        <Notice
          title={`${category ? "Nothing in this category" : "No items"} within ${RADIUS_KM} km yet`}
          text="Try another city, or be the first to list something here."
        />
      ) : (
        <>
          <ItemGrid items={data.items} />
          <div className="mt-12 text-center">
            <Link
              to={category ? `/all-items?category=${encodeURIComponent(category)}` : "/all-items"}
              className="btn btn-secondary px-8"
            >
              See all items
            </Link>
          </div>
        </>
      )}
    </>
  );
};

const Home = () => (
  <main>
    <Hero />
    <section className="page pt-20">
      <NearbyItems />
    </section>
    <HowItWorks />
    <EarnBanner />
  </main>
);

export default Home;
