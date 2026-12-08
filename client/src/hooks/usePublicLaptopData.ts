import { useCallback, useEffect, useRef, useState } from "react";
import { fetchPublicLaptops, type PublicLaptop } from "@/lib/public-laptop-data";

type PublicLaptopDataState = {
  data: PublicLaptop[] | null;
  loading: boolean;
  error: string | null;
  reload: () => Promise<PublicLaptop[] | null>;
};

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Unable to load public laptop data.";
}

export function usePublicLaptopData(): PublicLaptopDataState {
  const [data, setData] = useState<PublicLaptop[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestRef = useRef(0);

  const reload = useCallback(async () => {
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;
    setLoading(true);
    setError(null);

    try {
      const nextData = await fetchPublicLaptops();
      if (requestRef.current !== requestId) return nextData;
      setData(nextData);
      return nextData;
    } catch (loadError) {
      if (requestRef.current === requestId) {
        setData(null);
        setError(errorMessage(loadError));
      }
      throw loadError;
    } finally {
      if (requestRef.current === requestId) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload().catch(() => undefined);
  }, [reload]);

  return { data, loading, error, reload };
}
