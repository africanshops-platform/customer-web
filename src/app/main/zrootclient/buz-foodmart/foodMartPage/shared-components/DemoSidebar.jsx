import FoodMartFilterList from "./FoodMartFilterList";

function DemoSidebar(props) {
  return (
    <div
      className="flex flex-col h-screen p-6"
      style={{
        background: "linear-gradient(180deg, #f9fafb 0%, #f3f4f6 100%)",
      }}
    >
      {/* Filters */}
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
        <FoodMartFilterList {...props} />
      </div>
    </div>
  );
}

export default DemoSidebar;
