import { useEffect, useState } from 'react';

/**
 * The receipt's extras (status timeline, bank name, session ID, sender) for one statement row. `api` is the app's authenticated client factory;
 * `who` is 'user' or 'merchant'. A failure just means no extras: the receipt still shows everything the statement row has.
 */
export default function useReceiptExtras(api, who, tx) {
  const [extras, setExtras] = useState(null);
  const id = tx?.id;
  const ref = tx?.sourceReference;
  useEffect(() => {
    if (!id) { setExtras(null); return undefined; }
    let live = true;
    setExtras(null);
    api()
      .get(`/fintech-accounts/${who}/receipt/${encodeURIComponent(id)}`, { params: ref ? { ref } : undefined })
      .then((r) => { if (live) setExtras(r?.data?.receipt ?? r?.data?.payload?.receipt ?? null); })
      .catch(() => { if (live) setExtras(null); });
    return () => { live = false; };
  }, [api, who, id, ref]);
  return extras;
}
