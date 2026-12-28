import { useCallback, useEffect, useState } from "react";

// Every page and its address. Addresses that aren't here go to Home.
export const PATHS = {
  home:             "/",
  goal:             "/start",
  body:             "/start/body",
  lifestyle:        "/start/lifestyle",
  workout:          "/workout",
  progress:         "/progress",
  plan:             "/plan",
  "plan-overview":  "/plan/overview",
  "plan-nutrition": "/plan/nutrition",
  "plan-tools":     "/plan/tools",
  "body-fat":       "/body-fat",
  "sign-in":        "/sign-in",
};

const PAGES = Object.fromEntries(Object.entries(PATHS).map(([page, path]) => [path, page]));

// `page` is undefined for an unknown address. `from` is the page that opened this one, if any.
const readRoute = () => ({
  page: PAGES[window.location.pathname.replace(/\/+$/, "") || "/"],
  from: window.history.state?.from,
});

export function useRoute() {
  const [route, setRoute] = useState(readRoute);

  useEffect(() => {
    const update = () => setRoute(readRoute());
    window.addEventListener("popstate", update);
    return () => window.removeEventListener("popstate", update);
  }, []);

  // replace: the page being left isn't added to the browser's history.
  const go = useCallback((page, { replace = false } = {}) => {
    const now = readRoute();
    if (now.page === page) return;
    if (replace) window.history.replaceState({ from: now.from }, "", PATHS[page]);
    else window.history.pushState({ from: now.page }, "", PATHS[page]);
    setRoute(readRoute());
  }, []);

  return { ...route, go };
}
