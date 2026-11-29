import FilterList from "./FilterList";

/**
 * The DemoSidebar component.
 * The booking filters.
 */
function DemoSidebar({ onFilterChange }) {
  return (
    <div
      className="flex flex-col h-screen p-6"
      style={{
        background: "linear-gradient(180deg, #f9fafb 0%, #f3f4f6 100%)",
      }}
    >
      {/* Filters */}
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
        <FilterList onFilterChange={onFilterChange} />
      </div>
    </div>
  );
}

export default DemoSidebar;
