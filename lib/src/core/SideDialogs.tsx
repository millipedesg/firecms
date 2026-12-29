import React, { useContext, useEffect, useMemo, useState } from "react";
import { useSideDialogsController } from "../hooks/useSideDialogsController";
import { SideDialogDrawer } from "./internal/SideDialogDrawer";
import { ErrorBoundary } from "./components";
import {
    UnsavedChangesDialog,
    useNavigationUnsavedChangesDialog
} from "./internal/useUnsavedChangesDialog";
import { Box } from "@mui/material";
import { SideDialogPanelProps } from "../types";
import { CONTAINER_FULL_WIDTH } from "./internal/common";

export type SideDialogContextProps = {
    blocked: boolean,
    setBlocked: (blocked: boolean) => void,
    setBlockedNavigationMessage: (message?: React.ReactNode) => void,
    width?: string,
    close: (force?: boolean) => void
}

const SideDialogContext = React.createContext<SideDialogContextProps>({
    width: "",
    blocked: false,
    setBlocked: (blocked: boolean) => {
    },
    setBlockedNavigationMessage: (message?: React.ReactNode) => {
    },
    close: () => {
    }
});

/**
 * This hook is used to access the properties of a particular side dialog,
 * in contrast with {@link useSideDialogsController} which handles the
 * state of all the dialogs.
 */
export const useSideDialogContext = () => useContext<SideDialogContextProps>(SideDialogContext);

/**
 * This is the component in charge of rendering the side dialogs used
 * for editing entities. Use the {@link useSideEntityController} to open
 * and control the dialogs.
 * This component needs a parent {@link FireCMS}
 * {@link useSideDialogsController}
 * @category Components
 */
export function SideDialogs() {

    const sideDialogsController = useSideDialogsController();

    const sidePanels = sideDialogsController.sidePanels;

    const panels: (SideDialogPanelProps | undefined)[] = [...sidePanels];
    panels.push(undefined);

    // React Router only supports a single blocker at a time, so it is created
    // here and handed to the topmost panel only. Every panel is rendered with
    // the same component type so that stacking/closing panels never remounts them.
    const [topPanelBlocked, setTopPanelBlocked] = useState(false);

    const openPanelKeys = useMemo(() => sidePanels.map(p => p.key), [sidePanels]);

    const {
        navigationWasBlocked,
        handleOk: handleNavigationOk,
        handleCancel: handleNavigationCancel
    } = useNavigationUnsavedChangesDialog(
        topPanelBlocked && sidePanels.length > 0,
        openPanelKeys,
        () => setTopPanelBlocked(false)
    );

    const topIndex = sidePanels.length - 1;

    return <>
        {
            panels.map((panel, index) => {
                const isTop = index === topIndex;
                return <SideDialogView
                    key={`side_dialog_${index}`}
                    panel={panel}
                    offsetPosition={sidePanels.length - index - 1}
                    isTop={isTop}
                    onBlockedChange={isTop ? setTopPanelBlocked : undefined}
                    navigationWasBlocked={isTop && navigationWasBlocked}
                    handleNavigationOk={isTop ? handleNavigationOk : undefined}
                    handleNavigationCancel={isTop ? handleNavigationCancel : undefined}
                />;
            })
        }
    </>;
}

function SideDialogView({
                            offsetPosition,
                            panel,
                            isTop,
                            onBlockedChange,
                            navigationWasBlocked = false,
                            handleNavigationOk,
                            handleNavigationCancel
                        }: {
    offsetPosition: number,
    panel?: SideDialogPanelProps,
    isTop: boolean,
    /** Reports the dirty state to the parent that owns the navigation blocker. Only set for the topmost panel */
    onBlockedChange?: (blocked: boolean) => void,
    navigationWasBlocked?: boolean,
    handleNavigationOk?: () => void,
    handleNavigationCancel?: () => void
}) {

    // was the closing of the dialog requested by the drawer
    const [drawerCloseRequested, setDrawerCloseRequested] = useState<boolean>(false);
    const [blocked, setBlocked] = useState(false);
    const [blockedNavigationMessage, setBlockedNavigationMessage] = useState<React.ReactNode | undefined>();

    // only the topmost panel can block browser navigation
    useEffect(() => {
        if (isTop) onBlockedChange?.(blocked && !drawerCloseRequested);
    }, [isTop, blocked, drawerCloseRequested, onBlockedChange]);

    const widthRef = React.useRef<string | undefined>(panel?.width);
    const width = widthRef.current;

    const sideDialogsController = useSideDialogsController();

    useEffect(() => {
        if (panel)
            widthRef.current = panel.width;
    }, [panel]);

    useEffect(() => {
        if (!panel) {
            setBlocked(false);
            setDrawerCloseRequested(false);
            setBlockedNavigationMessage(undefined);
        }
    }, [panel, setBlocked, setDrawerCloseRequested, setBlockedNavigationMessage]);

    const handleDrawerCloseOk = () => {
        setBlocked(false);
        setDrawerCloseRequested(false);
        sideDialogsController.close();
        panel?.onClose?.();
    };

    const handleNavigationOkAndUnblock = () => {
        setBlocked(false);
        handleNavigationOk?.();
    };

    const handleDrawerCloseCancel = () => {
        setDrawerCloseRequested(false);
    };

    const onCloseRequest = (force?: boolean) => {
        if (blocked && !force) {
            setDrawerCloseRequested(true);
        } else {
            sideDialogsController.close();
            panel?.onClose?.();
        }
    };

    return (
        <SideDialogContext.Provider
            value={{
                blocked,
                setBlocked,
                setBlockedNavigationMessage,
                width,
                close: onCloseRequest
            }}>

            <SideDialogDrawer
                open={Boolean(panel)}
                onClose={onCloseRequest}
                offsetPosition={offsetPosition}
            >
                {panel &&
                    <Box
                        sx={(theme) => ({
                            display: "flex",
                            flexDirection: "column",
                            height: "100%",
                            transition: "width 250ms ease-in-out",
                            width: panel.width,
                            maxWidth: CONTAINER_FULL_WIDTH,
                            [theme.breakpoints.up("lg")]: {
                                maxWidth: "95vw"
                            }

                        })}>
                        <ErrorBoundary>
                            {panel.component}
                        </ErrorBoundary>
                    </Box>}

                {!panel && <div style={{ width }}/>}

            </SideDialogDrawer>

            <UnsavedChangesDialog
                open={navigationWasBlocked || drawerCloseRequested}
                handleOk={drawerCloseRequested ? handleDrawerCloseOk : handleNavigationOkAndUnblock}
                handleCancel={drawerCloseRequested ? handleDrawerCloseCancel : (handleNavigationCancel ?? handleDrawerCloseCancel)}
                body={blockedNavigationMessage}/>

        </SideDialogContext.Provider>

    );
}
