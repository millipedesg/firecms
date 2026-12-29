import { useEffect, useRef } from "react";
import { createBrowserRouter } from "react-router-dom";

type Router = ReturnType<typeof createBrowserRouter>;

/**
 * Dispose the router when it is replaced or the app unmounts.
 * React StrictMode runs every effect cleanup once right after mounting, while the
 * router is still in use, so the disposal waits to check it was not mounted again.
 */
export function useDisposeRouter(router: Router) {
    const mountedRouter = useRef<Router | null>(null);

    useEffect(() => {
        mountedRouter.current = router;
        return () => {
            mountedRouter.current = null;
            setTimeout(() => {
                if (mountedRouter.current !== router) router.dispose();
            });
        };
    }, [router]);
}
