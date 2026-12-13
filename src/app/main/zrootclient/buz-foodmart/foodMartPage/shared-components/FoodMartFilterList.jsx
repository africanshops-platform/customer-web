import { useState, useEffect } from "react";
import {
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Typography,
  Button,
  InputAdornment,
  IconButton,
  Divider,
  FormControlLabel,
  Switch,
} from "@mui/material";
import { Search, Clear, FilterList as FilterListIcon } from "@mui/icons-material";
import useSellerCountries from "app/configs/data/server-calls/countries/useCountries";
import { getDistrictsByLgaId, getLgasByStateId, getStateByCountryId } from "app/configs/data/client/RepositoryClient";
import { pickRegionCenter } from "src/app/main/zrootclient/shared-near/regionCenter";

const FOODMART_CATEGORIES = [
  { value: "restaurant", label: "🍽️ Restaurant" },
  { value: "bar", label: "🍺 Bar" },
  { value: "club", label: "🎵 Club / Nightclub" },
  { value: "lounge", label: "🍹 Lounge" },
  { value: "cafe", label: "☕ Café" },
  { value: "bakery", label: "🥐 Bakery" },
  { value: "fastfood", label: "🍔 Fast Food" },
  { value: "spot", label: "📍 Spot" },
];

const OPERATION_MODES = [
  { value: "RESTAURANT", label: "Restaurant" },
  { value: "CAFE", label: "Café" },
  { value: "CLUB", label: "Club / Lounge" },
  { value: "SPOT", label: "Spot" },
];

const inputSx = {
  backgroundColor: "white",
  borderRadius: "8px",
  "& .MuiInputBase-root": { fontSize: "1.5rem" },
  "& .MuiInputBase-input": { fontSize: "1.5rem" },
  "& .MuiInputLabel-root": { fontSize: "1.4rem" },
  "& .MuiSelect-select": { fontSize: "1.5rem" },
  "& .MuiOutlinedInput-root": {
    "&:hover fieldset": { borderColor: "#f97316" },
    "&.Mui-focused fieldset": { borderColor: "#ea580c" },
  },
};

/**
 * The restaurant filters, controlled by the page (reg-183): the values live in the address bar through usePersistentFilters, so a reload,
 * Back or a shared link keeps them. `values` uses the URL names: q, title, address, category, mode, country, state, lga, district, open, rating, sort.
 * Choosing a country clears its state, LGA and district (and so on down), but only when the person chooses: restoring from the address never wipes them.
 */
function FoodMartFilterList({ values, onChange, onClear, onRegionCenter, activeCount = 0 }) {
  const { data: COUNTRIES } = useSellerCountries();
  const keyword = values.q;
  const title = values.title;
  const address = values.address;
  const category = values.category;
  const operationMode = values.mode;
  const country = values.country;
  const state = values.state;
  const lga = values.lga;
  const district = values.district;

  const setKeyword = (x) => onChange({ q: x });
  const setTitle = (x) => onChange({ title: x });
  const setAddress = (x) => onChange({ address: x });
  const setCategory = (x) => onChange({ category: x });
  const setOperationMode = (x) => onChange({ mode: x });
  const setCountry = (x) => onChange({ country: x, state: "", lga: "", district: "" });
  const setState = (x) => onChange({ state: x, lga: "", district: "" });
  const setLga = (x) => onChange({ lga: x, district: "" });
  const setDistrict = (x) => onChange({ district: x });

  const [availableStates, setAvailableStates] = useState([]);
  const [availableLgas, setAvailableLgas] = useState([]);
  const [availableDistricts, setAvailableDistricts] = useState([]);
  const [statesLoading, setStatesLoading] = useState(false);
  const [lgasLoading, setLgasLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!country) {
      setAvailableStates([]);
      return undefined;
    }
    setStatesLoading(true);
    getStateByCountryId(country).then((res) => {
      if (!cancelled) setAvailableStates(res?.data?.states || []);
    }).finally(() => !cancelled && setStatesLoading(false));
    return () => { cancelled = true; };
  }, [country]);

  useEffect(() => {
    let cancelled = false;
    if (!state) {
      setAvailableLgas([]);
      return undefined;
    }
    setLgasLoading(true);
    getLgasByStateId(state).then((res) => {
      if (!cancelled) setAvailableLgas(res?.data?.lgas || []);
    }).finally(() => !cancelled && setLgasLoading(false));
    return () => { cancelled = true; };
  }, [state]);

  // Districts of the chosen LGA (founder 2026-10-13: Country > State > LGA > District is the location filter for near-me).
  useEffect(() => {
    let cancelled = false;
    if (!lga) {
      setAvailableDistricts([]);
      return undefined;
    }
    getDistrictsByLgaId(lga)
      .then((res) => {
        if (!cancelled) setAvailableDistricts(res?.data?.districts || []);
      })
      .catch(() => {
        if (!cancelled) setAvailableDistricts([]);
      });
    return () => {
      cancelled = true;
    };
  }, [lga]);

  // The most specific chosen region that has a centre point; the page uses it to recentre the near-me search.
  useEffect(() => {
    if (!onRegionCenter) return;
    onRegionCenter(
      pickRegionCenter(
        { district, lga, state, country },
        { districts: availableDistricts, lgas: availableLgas, states: availableStates, countries: COUNTRIES?.data?.countries || [] },
      ),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [district, lga, state, country, availableDistricts, availableLgas, availableStates, COUNTRIES]);

  const handleClearFilters = () => onClear();

  return (
    <div
      className="rounded-2xl shadow-lg p-6 w-full shrink-0 overflow-hidden"
      style={{
        background: "linear-gradient(135deg, #ffffff 0%, #fff7ed 50%, #ffedd5 100%)",
      }}
    >
      {/* Gradient Header */}
      <div
        className="flex items-center gap-3 mb-6 p-4 rounded-xl -mx-6 -mt-6"
        style={{
          background: "linear-gradient(135deg, #f97316 0%, #ea580c 100%)",
          boxShadow: "0 4px 15px rgba(249, 115, 22, 0.3)",
        }}
      >
        <FilterListIcon sx={{ color: "white", fontSize: "2.8rem" }} />
        <Typography variant="h6" sx={{ fontWeight: 700, color: "white", fontSize: "2.0rem" }}>
          Filter Restaurants
        </Typography>
      </div>

      <div className="space-y-4 overflow-y-auto overflow-x-hidden mt-4" style={{ maxHeight: "calc(100% - 80px)" }}>
        {/* Keyword Search */}
        <TextField
          fullWidth
          size="small"
          placeholder="Search restaurants..."
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          sx={inputSx}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Search className="text-orange-500" fontSize="small" />
              </InputAdornment>
            ),
            endAdornment: keyword && (
              <InputAdornment position="end">
                <IconButton size="small" onClick={() => setKeyword("")}>
                  <Clear fontSize="small" />
                </IconButton>
              </InputAdornment>
            ),
          }}
        />

        {/* Name Search */}
        <TextField
          fullWidth
          size="small"
          label="Restaurant Name"
          placeholder="Search by name..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          sx={inputSx}
          InputProps={{
            endAdornment: title && (
              <InputAdornment position="end">
                <IconButton size="small" onClick={() => setTitle("")}>
                  <Clear fontSize="small" />
                </IconButton>
              </InputAdornment>
            ),
          }}
        />

        {/* Address Search */}
        <TextField
          fullWidth
          size="small"
          label="Address"
          placeholder="Search by address..."
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          sx={inputSx}
          InputProps={{
            endAdornment: address && (
              <InputAdornment position="end">
                <IconButton size="small" onClick={() => setAddress("")}>
                  <Clear fontSize="small" />
                </IconButton>
              </InputAdornment>
            ),
          }}
        />

        <Divider className="my-2" />

        {/* Category */}
        <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "#374151", paddingTop: "4px", fontSize: "1.6rem" }}>
          Establishment Type
        </Typography>

        <FormControl fullWidth size="small" sx={inputSx}>
          <InputLabel id="category-label">Category</InputLabel>
          <Select
            labelId="category-label"
            value={category}
            label="Category"
            onChange={(e) => setCategory(e.target.value)}
          >
            <MenuItem sx={{ fontSize: "1.5rem" }} value="">
              <em>All Categories</em>
            </MenuItem>
            {FOODMART_CATEGORIES.map((c) => (
              <MenuItem sx={{ fontSize: "1.5rem" }} key={c.value} value={c.value}>
                {c.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {/* Operation Mode */}
        <FormControl fullWidth size="small" sx={inputSx}>
          <InputLabel id="opmode-label">Operation Mode</InputLabel>
          <Select
            labelId="opmode-label"
            value={operationMode}
            label="Operation Mode"
            onChange={(e) => setOperationMode(e.target.value)}
          >
            <MenuItem sx={{ fontSize: "1.5rem" }} value="">
              <em>All Modes</em>
            </MenuItem>
            {OPERATION_MODES.map((m) => (
              <MenuItem sx={{ fontSize: "1.5rem" }} key={m.value} value={m.value}>
                {m.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <Divider className="my-2" />

        {/* Location Section */}
        <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "#374151", paddingTop: "4px", fontSize: "1.6rem" }}>
          Location
        </Typography>

        {/* Country */}
        <FormControl fullWidth size="small" sx={inputSx}>
          <InputLabel id="country-label">Country</InputLabel>
          <Select
            labelId="country-label"
            value={country}
            label="Country"
            onChange={(e) => setCountry(e.target.value)}
          >
            <MenuItem sx={{ fontSize: "1.5rem" }} value="">
              <em>All Countries</em>
            </MenuItem>
            {COUNTRIES?.data?.countries?.map((c) => (
              <MenuItem sx={{ fontSize: "1.5rem" }} key={c.id} value={c.id}>
                {c.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {/* State */}
        <FormControl fullWidth size="small" disabled={!country} sx={inputSx}>
          <InputLabel id="state-label">State</InputLabel>
          <Select
            labelId="state-label"
            value={state}
            label="State"
            onChange={(e) => setState(e.target.value)}
          >
            <MenuItem sx={{ fontSize: "1.5rem" }} value="">
              <em>All States</em>
            </MenuItem>
            {statesLoading && (
              <MenuItem sx={{ fontSize: "1.5rem" }} disabled>
                <em>Loading...</em>
              </MenuItem>
            )}
            {availableStates?.map((s) => (
              <MenuItem sx={{ fontSize: "1.5rem" }} key={s.id} value={s.id}>
                {s.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {/* LGA */}
        <FormControl fullWidth size="small" disabled={!state} sx={inputSx}>
          <InputLabel id="lga-label">LGA</InputLabel>
          <Select
            labelId="lga-label"
            value={lga}
            label="LGA"
            onChange={(e) => setLga(e.target.value)}
          >
            <MenuItem sx={{ fontSize: "1.5rem" }} value="">
              <em>All LGAs</em>
            </MenuItem>
            {lgasLoading && (
              <MenuItem sx={{ fontSize: "1.5rem" }} disabled>
                <em>Loading...</em>
              </MenuItem>
            )}
            {availableLgas?.map((l) => (
              <MenuItem sx={{ fontSize: "1.5rem" }} key={l.id} value={l.id}>
                {l.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {/* District */}
        <FormControl fullWidth size="small" disabled={!lga} sx={{ backgroundColor: "white", borderRadius: "8px" }}>
          <InputLabel id="district-label">District</InputLabel>
          <Select labelId="district-label" value={district} label="District" onChange={(e) => setDistrict(e.target.value)}>
            <MenuItem sx={{ fontSize: "1.5rem" }} value="">
              <em>All Districts</em>
            </MenuItem>
            {availableDistricts.map((d) => (
              <MenuItem sx={{ fontSize: "1.5rem" }} key={d.id} value={d.id}>
                {d.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <Divider className="my-2" />

        {/* reg-183: open now, rating, sort */}
        <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "#374151", paddingTop: "4px", fontSize: "1.6rem" }}>
          Quick filters
        </Typography>
        <FormControlLabel
          control={<Switch checked={values.open === "1"} onChange={(e) => onChange({ open: e.target.checked ? "1" : "" })} color="warning" inputProps={{ "aria-label": "Open now" }} />}
          label={<span style={{ fontSize: "1.5rem" }}>Open now</span>}
        />
        <FormControl fullWidth size="small" sx={inputSx}>
          <InputLabel id="rating-label">Rating</InputLabel>
          <Select labelId="rating-label" value={values.rating} label="Rating" onChange={(e) => onChange({ rating: e.target.value })}>
            <MenuItem sx={{ fontSize: "1.5rem" }} value=""><em>Any rating</em></MenuItem>
            <MenuItem sx={{ fontSize: "1.5rem" }} value="4">4 stars and up</MenuItem>
            <MenuItem sx={{ fontSize: "1.5rem" }} value="3">3 stars and up</MenuItem>
          </Select>
        </FormControl>
        {values.rating && (
          <Typography sx={{ fontSize: "1.2rem", color: "#9a3412" }}>New restaurants with no rating yet are hidden while this is on.</Typography>
        )}
        <FormControl fullWidth size="small" sx={inputSx}>
          <InputLabel id="sort-label">Sort by</InputLabel>
          <Select labelId="sort-label" value={values.sort} label="Sort by" onChange={(e) => onChange({ sort: e.target.value })}>
            <MenuItem sx={{ fontSize: "1.5rem" }} value="new">Newest</MenuItem>
            <MenuItem sx={{ fontSize: "1.5rem" }} value="top">Top rated</MenuItem>
          </Select>
        </FormControl>

        {/* Clear Button */}
        <Button
          fullWidth
          variant="outlined"
          onClick={handleClearFilters}
          sx={{
            fontSize: "1.4rem",
            borderColor: "#ea580c",
            color: "#ea580c",
            marginTop: "8px",
            "&:hover": {
              borderColor: "#c2410c",
              backgroundColor: "#ffedd5",
            },
          }}
        >
          Clear Filters{activeCount > 0 ? ` (${activeCount})` : ""}
        </Button>
      </div>
    </div>
  );
}

export default FoodMartFilterList;
