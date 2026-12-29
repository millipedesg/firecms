import { Location } from "react-router-dom";

/**
 * Decide if a browser history navigation should be stopped because the topmost
 * side panel has unsaved changes. Navigations that leave that panel open are
 * allowed, such as closing a panel that was stacked on top of it.
 */
export function shouldBlockSidePanelNavigation({
                                                   currentLocation,
                                                   nextLocation,
                                                   historyAction,
                                                   openPanelKeys
                                               }: {
    currentLocation: Location,
    nextLocation: Location,
    historyAction: string,
    openPanelKeys: string[]
}): boolean {
    if (historyAction !== "POP" || openPanelKeys.length === 0)
        return false;

    // Entries added with `window.history.pushState` are unknown to the router, so
    // going back from one looks like a navigation to the current location. Blocking
    // it would make the router call `history.go(0)`, which reloads the page.
    if (currentLocation.key === nextLocation.key &&
        currentLocation.pathname === nextLocation.pathname)
        return false;

    // Compare by position, since the same entity can be open more than once
    const topIndex = openPanelKeys.length - 1;
    const nextPanelKeys: string[] = nextLocation.state?.panels ?? [];
    return nextPanelKeys[topIndex] !== openPanelKeys[topIndex];
}
