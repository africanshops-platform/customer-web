import React from "react";
import Select from "react-select";

const StateSelect = ({ value, onChange, states, label = "*State Origin", placeholder = "What state are you in?" }) => {
  return (
    <div>
      <label style={{ fontSize: "12px", fontWeight: "800" }}>{label}</label>
      <Select
        placeholder={placeholder}
        isClearable
        options={states}
        value={value}
        onChange={(value) => onChange(value)}
        // Options are API records ({ id, name, ... }), not { label, value }. Without these, react-select filters
        // on undefined fields, so typing in the box matched nothing ("No options") even though the list was full.
        getOptionLabel={(option) => option?.name ?? ""}
        getOptionValue={(option) => option?.id ?? option?.name ?? ""}
        formatOptionLabel={(option) => (
          <div className="flex flex-row items-center gap-3">
            <div>{option?.name}</div>
          </div>
        )}
        theme={(theme) => ({
          ...theme,
          borderRadius: 6,
          colors: {
            ...theme.colors,
            primary: "black",
            primary25: "#ffe4e6",
          },
        })}
        // Fix for options rendering clipped inside overflow-hidden containers —
        // react-select's menu is inline/absolute by default, so portal it to
        // <body> instead of letting a scrollable/clipped ancestor cut it down
        // to a sliver.
        menuPortalTarget={typeof document !== "undefined" ? document.body : undefined}
        styles={{ menuPortal: (base) => ({ ...base, zIndex: 9999 }) }}
      />
    </div>
  );
};

export default StateSelect;
