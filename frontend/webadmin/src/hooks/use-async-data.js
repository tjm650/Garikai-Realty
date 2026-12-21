"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const DATA_INVALIDATED_EVENT = "garikai-admin:data-invalidated";

function isKeyPrefix(prefix, key) {
  return prefix.length <= key.length && prefix.every((part, index) => part === key[index]);
}

export function useAsyncData({ queryKey, queryFn }) {
  const serializedKey = JSON.stringify(queryKey);
  const queryFnRef = useRef(queryFn);
  const requestId = useRef(0);
  const [state, setState] = useState({
    data: undefined,
    error: null,
    isLoading: true,
    isFetching: true,
    isError: false,
  });

  useEffect(() => {
    queryFnRef.current = queryFn;
  }, [queryFn]);

  const refetch = useCallback(async () => {
    const currentRequest = ++requestId.current;
    setState((current) => ({
      ...current,
      isLoading: current.data === undefined,
      isFetching: true,
      isError: false,
      error: null,
    }));

    try {
      const data = await queryFnRef.current();
      if (currentRequest === requestId.current) {
        setState({
          data,
          error: null,
          isLoading: false,
          isFetching: false,
          isError: false,
        });
      }
      return data;
    } catch (error) {
      if (currentRequest === requestId.current) {
        setState((current) => ({
          ...current,
          error,
          isLoading: false,
          isFetching: false,
          isError: true,
        }));
      }
      return undefined;
    }
  }, [serializedKey]);

  useEffect(() => {
    const key = JSON.parse(serializedKey);
    const invalidate = (event) => {
      if (isKeyPrefix(event.detail.queryKey, key)) {
        void refetch();
      }
    };

    window.addEventListener(DATA_INVALIDATED_EVENT, invalidate);
    void refetch();
    return () => window.removeEventListener(DATA_INVALIDATED_EVENT, invalidate);
  }, [refetch, serializedKey]);

  return { ...state, refetch };
}

export function useDataInvalidator() {
  const invalidateQueries = useCallback(async ({ queryKey }) => {
    window.dispatchEvent(
      new CustomEvent(DATA_INVALIDATED_EVENT, { detail: { queryKey } }),
    );
  }, []);

  return useMemo(() => ({ invalidateQueries }), [invalidateQueries]);
}
