import { useSyncExternalStore } from "react";
import { useQuery } from "react-query";
import { useAppSelector } from "app/store/hooks";
import { selectUser } from "src/app/auth/user/store/userSlice";
import { getUserShoppingCart } from "app/configs/data/client/RepositoryAuthClient";
import { searchMarketsApi } from "app/configs/data/client/RepositoryClient";
import { areaLabel, browseFilter } from "./browseArea";

// "Show all markets" is remembered for this area only, across the marketplace pages; a different market filters again.
let shownAllFor = null;
const listeners = new Set();
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const setShownAllFor = (id) => {
  shownAllFor = id;
  listeners.forEach((listener) => listener());
};

export default function useBrowseArea() {
  const user = useAppSelector(selectUser);
  const signedIn = Boolean(user?.id) && user.id !== "new";
  // the same key as useMyCart, so adding or removing an item updates the filter
  const cart = useQuery(["__cart"], getUserShoppingCart, { enabled: signedIn });
  const area = (signedIn && cart.data?.data?.browse) || null;
  const market = useQuery(
    ["market-info", area?.id],
    () => searchMarketsApi({ market: area.id, limit: 1 }),
    {
      enabled: area?.level === "market",
      staleTime: 300000,
    },
  );
  const hidden = useSyncExternalStore(subscribe, () => shownAllFor);
  const showAll = Boolean(area) && hidden === area.id;

  return {
    area,
    name: areaLabel(area, market.data?.data?.markets?.[0]?.name),
    showAll,
    filter: showAll ? {} : browseFilter(area),
    showAllMarkets: () => setShownAllFor(area?.id),
    backToArea: () => setShownAllFor(null),
  };
}
