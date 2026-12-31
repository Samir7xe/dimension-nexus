
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type ProductRecord = Record<string, unknown>;

type FashionResponse = {
  success: boolean;
  categories?: ProductRecord[];
  collections?: ProductRecord[];
  products?: ProductRecord[];
};

type ProductDataContextValue = {
  products: ProductRecord[];
  fashionData: FashionResponse | null;
  productsReady: boolean;
  fashionReady: boolean;
  isReady: boolean;
  productsError: boolean;
  fashionError: boolean;
  refreshAll: () => Promise<void>;
};

const ProductDataContext =
  createContext<ProductDataContextValue | null>(null);

// Prevent the same image from being scheduled more than once
// while navigating between pages in the same browser session.
const scheduledImagePreloads = new Set<string>();

function collectImageUrls(
  value: unknown,
  key = "",
  urls = new Set<string>()
): Set<string> {
  if (typeof value === "string") {
    if (
      /(image|logo|thumbnail|photo|picture|fileurl)/i.test(key) &&
      value.trim()
    ) {
      try {
        const url = new URL(value.trim(), window.location.origin);

        if (
          url.protocol === "https:" ||
          url.origin === window.location.origin
        ) {
          urls.add(url.toString());
        }
      } catch {
        // Ignore invalid image URLs.
      }
    }

    return urls;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      collectImageUrls(item, key, urls);
    }

    return urls;
  }

  if (value && typeof value === "object") {
    for (const [childKey, childValue] of Object.entries(value)) {
      collectImageUrls(childValue, childKey, urls);
    }
  }

  return urls;
}

function preloadImagesInBackground(value: unknown) {
  if (typeof window === "undefined") return;

  const urls = Array.from(collectImageUrls(value)).filter(
    (url) => !scheduledImagePreloads.has(url)
  );

  if (urls.length === 0) return;

  for (const url of urls) {
    scheduledImagePreloads.add(url);
  }

  let nextIndex = 0;
  let activeCount = 0;

  const maxConcurrentLoads = 3;

  const loadNextImages = () => {
    while (
      activeCount < maxConcurrentLoads &&
      nextIndex < urls.length
    ) {
      const url = urls[nextIndex];
      nextIndex += 1;
      activeCount += 1;

      const image = new window.Image();

      // Ensure each image releases its loading slot only once.
      let finished = false;

      const finish = () => {
        if (finished) return;

        finished = true;
        activeCount -= 1;

        loadNextImages();
      };

      image.onload = finish;
      image.onerror = finish;
      image.decoding = "async";
      image.src = url;

      // Cached images may already be complete.
      // The guard above prevents double completion.
      if (image.complete) {
        finish();
      }
    }
  };

  // Let the initial page render before background image downloads begin.
  window.setTimeout(loadNextImages, 1500);
}

async function fetchAllProducts(
  signal?: AbortSignal
): Promise<ProductRecord[]> {
  const limit = 100;
  const firstQuery = new URLSearchParams({
    page: "1",
    limit: String(limit),
    facets: "false",
  });

  const firstResponse = await fetch(
    `/api/products?${firstQuery.toString()}`,
    {
      method: "GET",
      cache: "no-store",
      credentials: "same-origin",
      signal,
    }
  );

  if (!firstResponse.ok) {
    throw new Error("Unable to load products.");
  }

  const firstData = await firstResponse.json();

  if (
    !firstData?.success ||
    !Array.isArray(firstData.products)
  ) {
    throw new Error("Invalid products response.");
  }

  const allProducts: ProductRecord[] = [
    ...firstData.products,
  ];

  const totalPages = Math.min(
    Math.max(Number(firstData.totalPages) || 1, 1),
    100
  );

  for (let page = 2; page <= totalPages; page += 1) {
    if (signal?.aborted) {
      throw new DOMException("Request aborted", "AbortError");
    }

    const query = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      facets: "false",
    });

    const response = await fetch(
      `/api/products?${query.toString()}`,
      {
        method: "GET",
        cache: "no-store",
        credentials: "same-origin",
        signal,
      }
    );

    if (!response.ok) {
      throw new Error("Unable to load all product pages.");
    }

    const data = await response.json();

    if (
      !data?.success ||
      !Array.isArray(data.products)
    ) {
      throw new Error("Invalid product page response.");
    }

    allProducts.push(...data.products);
  }

  return allProducts;
}

async function fetchFashionData(
  signal?: AbortSignal
): Promise<FashionResponse> {
  const response = await fetch(
    "/api/fashion/collections",
    {
      method: "GET",
      cache: "no-store",
      credentials: "same-origin",
      signal,
    }
  );

  if (!response.ok) {
    throw new Error("Unable to load Fashion collections.");
  }

  const data = await response.json();

  if (!data?.success) {
    throw new Error("Invalid Fashion response.");
  }

  return data as FashionResponse;
}

export function ProductDataProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [fashionData, setFashionData] =
    useState<FashionResponse | null>(null);

  const [productsReady, setProductsReady] = useState(false);
  const [fashionReady, setFashionReady] = useState(false);

  const [productsError, setProductsError] = useState(false);
  const [fashionError, setFashionError] = useState(false);

  const loadAll = useCallback(
    async (signal?: AbortSignal) => {
      setProductsError(false);
      setFashionError(false);

      const [productResult, fashionResult] =
        await Promise.allSettled([
          fetchAllProducts(signal),
          fetchFashionData(signal),
        ]);

      if (signal?.aborted) return;

      if (productResult.status === "fulfilled") {
        setProducts(productResult.value);
        setProductsReady(true);

        preloadImagesInBackground(productResult.value);
      } else {
        setProductsError(true);
        setProductsReady(false);
      }

      if (fashionResult.status === "fulfilled") {
        setFashionData(fashionResult.value);
        setFashionReady(true);

        preloadImagesInBackground(fashionResult.value);
      } else {
        setFashionError(true);
        setFashionReady(false);
      }
    },
    []
  );

  useEffect(() => {
    const controller = new AbortController();

    void loadAll(controller.signal);

    return () => {
      controller.abort();
    };
  }, [loadAll]);

  const refreshAll = useCallback(async () => {
    setProductsReady(false);
    setFashionReady(false);

    await loadAll();
  }, [loadAll]);

  const value = useMemo<ProductDataContextValue>(
    () => ({
      products,
      fashionData,
      productsReady,
      fashionReady,
      isReady: productsReady && fashionReady,
      productsError,
      fashionError,
      refreshAll,
    }),
    [
      products,
      fashionData,
      productsReady,
      fashionReady,
      productsError,
      fashionError,
      refreshAll,
    ]
  );

  return (
    <ProductDataContext.Provider value={value}>
      {children}
    </ProductDataContext.Provider>
  );
}

export function useProductData() {
  const context = useContext(ProductDataContext);

  if (!context) {
    throw new Error(
      "useProductData must be used inside ProductDataProvider."
    );
  }

  return context;
}
