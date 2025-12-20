// lib/useAppwrite.ts
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert } from "react-native";

type AnyRecord = Record<string, unknown>;

interface UseAppwriteOptions<TData, TParams extends AnyRecord = AnyRecord> {
  // ✅ params optional so you can call: useAppwrite({ fn: getCategories })
  fn: (params?: TParams) => Promise<TData>;
  params?: TParams;
  skip?: boolean;
  alertOnError?: boolean;
  // ✅ optional: auto refetch when params change
  refetchOnParamsChange?: boolean;
}

interface UseAppwriteReturn<TData, TParams extends AnyRecord = AnyRecord> {
  data: TData | null;
  loading: boolean;
  error: string | null;
  refetch: (newParams?: TParams) => Promise<TData | null>;
}

const useAppwrite = <TData, TParams extends AnyRecord = AnyRecord>({
  fn,
  params,
  skip = false,
  alertOnError = false,
  refetchOnParamsChange = false,
}: UseAppwriteOptions<TData, TParams>): UseAppwriteReturn<TData, TParams> => {
  const [data, setData] = useState<TData | null>(null);
  const [loading, setLoading] = useState<boolean>(!skip);
  const [error, setError] = useState<string | null>(null);

  const paramsRef = useRef<TParams | undefined>(params);
  useEffect(() => {
    paramsRef.current = params;
  }, [params]);

  const fetchData = useCallback(
    async (fetchParams?: TParams): Promise<TData | null> => {
      setLoading(true);
      setError(null);

      try {
        const result = await fn(fetchParams);
        setData(result);
        return result;
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : "An unknown error occurred";
        setError(msg);
        if (alertOnError) Alert.alert("Error", msg);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [fn, alertOnError]
  );

  // initial fetch
  useEffect(() => {
    if (!skip) fetchData(paramsRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skip]);

  // optional: refetch on params change (disabled by default to keep your old behavior)
  useEffect(() => {
    if (!refetchOnParamsChange || skip) return;
    fetchData(paramsRef.current);
  }, [refetchOnParamsChange, skip, fetchData, params]);

  const refetch = useCallback(
    async (newParams?: TParams) => fetchData(newParams ?? paramsRef.current),
    [fetchData]
  );

  return { data, loading, error, refetch };
};

export default useAppwrite;
