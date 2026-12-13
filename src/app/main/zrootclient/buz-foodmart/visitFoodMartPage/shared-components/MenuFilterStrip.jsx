import { Chip, FormControl, MenuItem, Select, Switch } from "@mui/material";

/** Dish sort choices, the URL value first. */
export const MENU_SORTS = [
  { value: "new", label: "Newest" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
];

/** Every dish filter and its empty value; they live in the address bar (reg-183), so a reload keeps them. */
export const MENU_FILTER_DEFAULTS = { cat: "", fm: "", avail: "", msort: "new" };

/** The dish filters as API parameters; nothing empty is sent. */
export function menuApiFiltersFrom(v) {
  const f = {};
  if (v.cat) f.category = v.cat;
  if (v.fm) f.fulfillmentMode = v.fm;
  if (v.avail === "1") f.availableOnly = "true";
  if (v.msort && v.msort !== "new") f.sort = v.msort;
  return f;
}

/**
 * The strip above the dishes (F-02): category chips, Ready now / Cooked to order, available only, sort.
 * `categories` come from the restaurant's whole menu so the chips do not vanish while one is chosen.
 */
export default function MenuFilterStrip({ values, onChange, onClear, categories = [], total, activeCount = 0 }) {
  const chip = (label, active, onClick, key) => (
    <Chip
      key={key || label}
      label={label}
      onClick={onClick}
      clickable
      sx={{
        fontWeight: 700,
        backgroundColor: active ? "#ea580c" : "#fff7ed",
        color: active ? "#fff" : "#c2410c",
        border: "1px solid #fdba74",
        "&:hover": { backgroundColor: active ? "#c2410c" : "#ffedd5" },
      }}
    />
  );

  return (
    <div className="px-8 pt-4 pb-2" data-testid="menu-filter-strip" style={{ background: "rgba(0,0,0,0.35)", color: "#ffedd5", borderBottom: "1px solid rgba(255,255,255,0.12)" }}>
      <div className="flex flex-wrap items-center gap-8">
        {chip("All", !values.cat, () => onChange({ cat: "" }), "cat-all")}
        {categories.map((c) => chip(c, values.cat === c, () => onChange({ cat: values.cat === c ? "" : c }), `cat-${c}`))}
      </div>
      <div className="flex flex-wrap items-center gap-12 mt-8">
        {chip("Ready now", values.fm === "READY", () => onChange({ fm: values.fm === "READY" ? "" : "READY" }))}
        {chip("Cooked to order", values.fm === "COOK_TO_ORDER", () => onChange({ fm: values.fm === "COOK_TO_ORDER" ? "" : "COOK_TO_ORDER" }))}
        <label className="flex items-center gap-4 text-14 font-semibold" style={{ color: "#ffedd5" }}>
          <Switch size="small" color="warning" checked={values.avail === "1"} onChange={(e) => onChange({ avail: e.target.checked ? "1" : "" })} inputProps={{ "aria-label": "Available only" }} />
          Available only
        </label>
        <FormControl size="small" sx={{ minWidth: 190 }}>
          <Select value={values.msort} onChange={(e) => onChange({ msort: e.target.value })} inputProps={{ "aria-label": "Sort dishes" }} sx={{ fontSize: "1.4rem", color: "#fff7ed", backgroundColor: "rgba(255,255,255,0.08)", ".MuiOutlinedInput-notchedOutline": { borderColor: "rgba(253,186,116,0.6)" }, ".MuiSvgIcon-root": { color: "#fed7aa" } }}>
            {MENU_SORTS.map((s) => (
              <MenuItem key={s.value} value={s.value} sx={{ fontSize: "1.4rem" }}>{s.label}</MenuItem>
            ))}
          </Select>
        </FormControl>
        {activeCount > 0 && (
          <button type="button" onClick={onClear} className="text-14 font-bold" style={{ color: "#fdba74" }}>
            Clear filters ({activeCount})
          </button>
        )}
        <span className="ml-auto text-14" style={{ color: "#fed7aa" }}>{typeof total === "number" ? `${total} ${total === 1 ? "dish" : "dishes"}` : ""}</span>
      </div>
    </div>
  );
}
