import { Map, Search } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import ItemGrid, { ItemGridSkeleton } from "../components/ItemGrid";
import Notice from "../components/Notice";
import Pager from "../components/Pager";
import PlaceButton from "../components/PlaceButton";
import PlacePrompt from "../components/PlacePrompt";
import { usePlace } from "../context/usePlace";
import { useFetch } from "../hooks/useFetch";
import { CATEGORIES, RADIUS_KM } from "../utils/constants";

const FILTERS = ["search", "category", "minPrice", "maxPrice", "sort"];

// The filters live in the URL, so a search can be shared, bookmarked and undone with Back
const AllItems = () => {
  const { place, setShowPlaces } = usePlace();
  const [params, setParams] = useSearchParams();
  const query = new URLSearchParams({ limit: 12, lat: place?.lat, lng: place?.lng });
  [...FILTERS, "page"].forEach((key) => params.get(key) && query.set(key, params.get(key)));
  const { data, error, loading, reload } = useFetch(place && `/api/items?${query}`);
  const hasFilters = FILTERS.some((key) => key !== "sort" && params.get(key));

  const applyFilters = (event) => {
    event.preventDefault();
    const next = new URLSearchParams();
    new FormData(event.currentTarget).forEach((value, key) => {
      if (value.trim()) next.set(key, value.trim());
    });
    setParams(next); // back to page 1
  };
  const submitOnChange = (event) => event.target.form.requestSubmit();
  const changePage = (page) => {
    const next = new URLSearchParams(params);
    next.set("page", page);
    setParams(next);
    window.scrollTo(0, 0);
  };
  const initial = (key) => params.get(key) ?? "";

  if (!place) {
    return (
      <div className="min-h-[70vh] bg-canvas px-4 py-16">
        <PlacePrompt />
      </div>
    );
  }
  return (
    <div className="page min-h-screen py-10 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <h1 className="page-title">
            {data ? `${data.total} ${data.total === 1 ? "item" : "items"} available` : "Items near you"}
          </h1>
          <PlaceButton className="mt-2 min-h-[32px] text-muted hover:text-ink" />
        </div>
        <Link to="/map" className="btn btn-secondary">
          <Map className="h-4 w-4" /> View Map
        </Link>
      </div>

      {/* The key resets the inputs when the URL changes from outside, such as the search in the navbar */}
      <form
        key={params.toString()}
        onSubmit={applyFilters}
        className="mb-10 mt-8 grid grid-cols-2 gap-3 border-y border-line py-5 lg:grid-cols-[2fr_1.3fr_1fr_1fr_1.3fr]"
      >
        <div className="relative col-span-2 lg:col-span-1">
          <input
            name="search"
            type="search"
            aria-label="Search"
            placeholder="Search items"
            defaultValue={initial("search")}
            className="field pr-12"
          />
          <button
            aria-label="Apply"
            className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-muted hover:text-ink"
          >
            <Search className="h-4 w-4" />
          </button>
        </div>
        <select name="category" aria-label="Category" defaultValue={initial("category")} onChange={submitOnChange} className="field">
          <option value="">All categories</option>
          {CATEGORIES.map((category) => (
            <option key={category}>{category}</option>
          ))}
        </select>
        <select name="sort" aria-label="Sort by" defaultValue={initial("sort")} onChange={submitOnChange} className="field lg:order-last">
          <option value="">Nearest first</option>
          <option value="latest">Newest</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
          <option value="rating">Top rated</option>
        </select>
        <input name="minPrice" type="number" min="0" aria-label="Minimum monthly price" placeholder="Min ₹/month" defaultValue={initial("minPrice")} className="field" />
        <input name="maxPrice" type="number" min="0" aria-label="Maximum monthly price" placeholder="Max ₹/month" defaultValue={initial("maxPrice")} className="field" />
      </form>

      {loading ? (
        <ItemGridSkeleton />
      ) : !data ? (
        <Notice title={error} action="Try again" onAction={reload} />
      ) : data.total > 0 && data.items.length === 0 ? (
        // The place changed while a later page was open
        <Notice title="There are no more items on this page" action="Go to page 1" onAction={() => changePage(1)} />
      ) : data.total === 0 ? (
        <Notice
          title={`No items found within ${RADIUS_KM} km`}
          text={hasFilters ? "Try a different search or fewer filters." : "Try another city, or check back soon."}
          action={hasFilters ? "Clear filters" : "Change location"}
          onAction={() => (hasFilters ? setParams({}) : setShowPlaces(true))}
        />
      ) : (
        <>
          <ItemGrid items={data.items} />
          <Pager page={data.page} pages={data.pages} onChange={changePage} />
        </>
      )}
    </div>
  );
};

export default AllItems;
