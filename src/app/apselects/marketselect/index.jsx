import React from "react";
import Select from "react-select";
// import useCountries from '../../hooks/useCountries'
// import useSellerCountries from 'app/configs/data/server-calls/countries/useCountries'

const MarketSelect = ({ value, onChange, markets, label = "*Shop/Business market Origin", placeholder = "What market are you in?" }) => {
  // const { getAll } = useCountries()

  return (
    <div>
      <label style={{ fontSize: "12px", fontWeight: "800" }}>{label}</label>
      <Select
        placeholder={placeholder}
        isClearable
        options={markets}
        value={value}
        onChange={(value) => onChange(value)}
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

export default MarketSelect;
