import { Search } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import ItemCard from "../components/ItemCard";
import Loading from "../components/Loading";
import Notice from "../components/Notice";
import Pager from "../components/Pager";
import { useFetch } from "../hooks/useFetch";
import { CATEGORIES, LOCATIONS } from "../utils/constants";

const FILTERS = ["search", "category", "location", "minPrice", "maxPrice", "sort"];
const inputStyle =
  "w-full px-3 py-2.5 text-sm rounded-lg border border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500";

// The filters live in the URL, so a search can be shared, bookmarked and undone with Back
const AllItems = () => {
  const [params, setParams] = useSearchParams();
  const query = new URLSearchParams({ limit: 12 });
  [...FILTERS, "page"].forEach((key) => params.get(key) && query.set(key, params.get(key)));
  const { data, error, loading, reload } = useFetch(`/api/items?${query}`);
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

  return (
    <div className="min-h-screen bg-gray-50 px-4 sm:px-6 py-10">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-2">Explore All Items</h1>
        <p className="text-gray-500 mb-8">
          {data ? `${data.total} ${data.total === 1 ? "item" : "items"} available` : "Discover what you can rent"}
        </p>

        {/* The key resets the inputs when the URL changes from outside, such as the search in the navbar */}
        <form
          key={params.toString()}
          onSubmit={applyFilters}
          className="grid grid-cols-2 lg:grid-cols-7 gap-3 mb-10"
        >
          <div className="col-span-2 flex gap-2">
            <input
              name="search"
              type="search"
              aria-label="Search"
              placeholder="Search items"
              defaultValue={initial("search")}
              className={inputStyle}
            />
            <button aria-label="Apply" className="bg-teal-600 text-white px-4 rounded-lg hover:bg-teal-700">
              <Search className="w-4 h-4" />
            </button>
          </div>
          <select name="category" aria-label="Category" defaultValue={initial("category")} onChange={submitOnChange} className={inputStyle}>
            <option value="">All categories</option>
            {CATEGORIES.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
          <select name="location" aria-label="Location" defaultValue={initial("location")} onChange={submitOnChange} className={inputStyle}>
            <option value="">All locations</option>
            {LOCATIONS.map((location) => (
              <option key={location}>{location}</option>
            ))}
          </select>
          <input name="minPrice" type="number" min="0" aria-label="Minimum monthly price" placeholder="Min ₹/month" defaultValue={initial("minPrice")} className={inputStyle} />
          <input name="maxPrice" type="number" min="0" aria-label="Maximum monthly price" placeholder="Max ₹/month" defaultValue={initial("maxPrice")} className={inputStyle} />
          <select name="sort" aria-label="Sort by" defaultValue={initial("sort")} onChange={submitOnChange} className={inputStyle}>
            <option value="">Newest</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
            <option value="rating">Top rated</option>
          </select>
        </form>

        {loading ? (
          <Loading />
        ) : !data ? (
          <Notice title={error} action="Try again" onAction={reload} />
        ) : data.items.length === 0 ? (
          <Notice
            title="No items found"
            text={hasFilters ? "Try a different search or fewer filters." : "Please check back soon."}
            action={hasFilters ? "Clear filters" : undefined}
            onAction={() => setParams({})}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {data.items.map((item) => (
                <ItemCard key={item._id} item={item} />
              ))}
            </div>
            <Pager page={data.page} pages={data.pages} onChange={changePage} />
          </>
        )}
      </div>
    </div>
  );
};

export default AllItems;
