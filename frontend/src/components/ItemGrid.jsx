import ItemCard from "./ItemCard";

const GRID = "grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

export const ItemGridSkeleton = ({ count = 8 }) => (
  <div className={GRID} role="status" aria-label="Loading">
    {Array.from({ length: count }, (_, index) => (
      <div key={index} className="animate-pulse">
        <div className="aspect-[4/3] rounded-2xl bg-line" />
        <div className="mt-4 h-4 w-2/3 rounded bg-line" />
        <div className="mt-2.5 h-3.5 w-1/2 rounded bg-line" />
        <div className="mt-3 h-4 w-1/3 rounded bg-line" />
      </div>
    ))}
  </div>
);

const ItemGrid = ({ items }) => (
  <div className={GRID}>
    {items.map((item) => (
      <ItemCard key={item._id} item={item} />
    ))}
  </div>
);

export default ItemGrid;
