import React, { useContext, useEffect, useState } from "react";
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

    return <>
        {
            panels.map((panel, index) => {
                const enableNavigationBlocker = sidePanels.length > 0 && index === sidePanels.length - 1;
                const sharedProps = {
                    panel,
                    offsetPosition: sidePanels.length - index - 1
                };
                return enableNavigationBlocker
                    ? <SideDialogViewWithNavigationBlocker
                        key={`side_dialog_${index}`}
                        {...sharedProps}/>
                    : <SideDialogViewBase
                        key={`side_dialog_${index}`}
                        {...sharedProps}/>;
            })
        }
    </>;
}

function SideDialogViewWithNavigationBlocker({
                                                 offsetPosition,
                                                 panel
                                             }: {
    offsetPosition: number,
    panel?: SideDialogPanelProps
}) {
    const [drawerCloseRequested, setDrawerCloseRequested] = useState(false);
    const [blocked, setBlocked] = useState(false);
    const [blockedNavigationMessage, setBlockedNavigationMessage] = useState<React.ReactNode | undefined>();

    const {
        navigationWasBlocked,
        handleOk: handleNavigationOk,
        handleCancel: handleNavigationCancel
    } = useNavigationUnsavedChangesDialog(
        blocked && !drawerCloseRequested,
        () => setBlocked(false)
    );

    return (
        <SideDialogViewBase
            offsetPosition={offsetPosition}
            panel={panel}
            blocked={blocked}
            setBlocked={setBlocked}
            blockedNavigationMessage={blockedNavigationMessage}
            setBlockedNavigationMessage={setBlockedNavigationMessage}
            drawerCloseRequested={drawerCloseRequested}
            setDrawerCloseRequested={setDrawerCloseRequested}
            navigationWasBlocked={navigationWasBlocked}
            handleNavigationOk={handleNavigationOk}
            handleNavigationCancel={handleNavigationCancel}
        />
    );
}

function SideDialogViewBase({
                                offsetPosition,
                                panel,
                                blocked: blockedProp,
                                setBlocked: setBlockedProp,
                                blockedNavigationMessage: blockedNavigationMessageProp,
                                setBlockedNavigationMessage: setBlockedNavigationMessageProp,
                                drawerCloseRequested: drawerCloseRequestedProp,
                                setDrawerCloseRequested: setDrawerCloseRequestedProp,
                                navigationWasBlocked = false,
                                handleNavigationOk,
                                handleNavigationCancel
                            }: {
    offsetPosition: number,
    panel?: SideDialogPanelProps,
    blocked?: boolean,
    setBlocked?: (blocked: boolean) => void,
    blockedNavigationMessage?: React.ReactNode,
    setBlockedNavigationMessage?: (message?: React.ReactNode) => void,
    drawerCloseRequested?: boolean,
    setDrawerCloseRequested?: (requested: boolean) => void,
    navigationWasBlocked?: boolean,
    handleNavigationOk?: () => void,
    handleNavigationCancel?: () => void
}) {

    const [localDrawerCloseRequested, setLocalDrawerCloseRequested] = useState(false);
    const [localBlocked, setLocalBlocked] = useState(false);
    const [localBlockedNavigationMessage, setLocalBlockedNavigationMessage] = useState<React.ReactNode | undefined>();

    const blocked = blockedProp ?? localBlocked;
    const setBlocked = setBlockedProp ?? setLocalBlocked;
    const blockedNavigationMessage = blockedNavigationMessageProp ?? localBlockedNavigationMessage;
    const setBlockedNavigationMessage = setBlockedNavigationMessageProp ?? setLocalBlockedNavigationMessage;
    const drawerCloseRequested = drawerCloseRequestedProp ?? localDrawerCloseRequested;
    const setDrawerCloseRequested = setDrawerCloseRequestedProp ?? setLocalDrawerCloseRequested;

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
                handleOk={drawerCloseRequested ? handleDrawerCloseOk : (handleNavigationOk ?? handleDrawerCloseOk)}
                handleCancel={drawerCloseRequested ? handleDrawerCloseCancel : (handleNavigationCancel ?? handleDrawerCloseCancel)}
                body={blockedNavigationMessage}/>

        </SideDialogContext.Provider>

    );
}
