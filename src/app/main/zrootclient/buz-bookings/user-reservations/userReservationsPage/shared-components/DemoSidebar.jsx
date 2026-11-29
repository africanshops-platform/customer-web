import UserAccountLeads from "src/app/main/zrootclient/components/UserAccountLeads";

/**
 * DemoSidebar Component
 * The account links.
 */
function DemoSidebar() {
  return (
    <div className="h-full flex flex-col p-6 md:p-8 overflow-hidden">
      {/* User account links */}
      <div
        className="flex-1 min-h-0 overflow-y-auto"
        style={{
          scrollbarWidth: "thin",
          scrollbarColor: "#ea580c #f5f5f4",
        }}
      >
        <UserAccountLeads />
      </div>
    </div>
  );
}

export default DemoSidebar;
