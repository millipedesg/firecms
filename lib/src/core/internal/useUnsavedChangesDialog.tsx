import React, { useCallback, useEffect } from "react";
import { BlockerFunction, useBlocker } from "react-router-dom";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import { CustomDialogActions } from "../components";
import { shouldBlockSidePanelNavigation } from "./should_block_navigation";

export function useNavigationUnsavedChangesDialog(when: boolean, openPanelKeys: string[], onSuccess: () => void):
    {
        navigationWasBlocked: boolean,
        handleCancel: () => void,
        handleOk: () => void
    } {

    const shouldBlock = useCallback<BlockerFunction>(
        (navigation) => when && shouldBlockSidePanelNavigation({
            ...navigation,
            openPanelKeys
        }),
        [when, openPanelKeys]
    );

    const blocker = useBlocker(shouldBlock);

    const handleCancel = useCallback(() => {
        if (blocker.state === "blocked") {
            blocker.reset();
        }
    }, [blocker]);

    const handleOk = useCallback(() => {
        onSuccess();
        if (blocker.state === "blocked") {
            blocker.proceed();
        }
    }, [blocker, onSuccess]);

    useEffect(() => {
        if (!when && blocker.state === "blocked") {
            blocker.reset();
        }
    }, [when, blocker]);

    return {
        navigationWasBlocked: blocker.state === "blocked",
        handleCancel,
        handleOk
    };
}

export interface UnsavedChangesDialogProps {
    open: boolean;
    body?: React.ReactNode;
    title?: string;
    handleOk: () => void;
    handleCancel: () => void;
}

export function UnsavedChangesDialog({
                                         open,
                                         handleOk,
                                         handleCancel,
                                         body,
                                         title
                                     }: UnsavedChangesDialogProps) {

    return (
        <Dialog
            keepMounted={false}
            open={open}
            onClose={handleCancel}
            aria-labelledby="alert-dialog-title"
            aria-describedby="alert-dialog-description"
        >
            <DialogTitle >
                {title ?? "Unsaved changes"}
            </DialogTitle>
            <DialogContent>
                {body && <DialogContentText>
                    {body}
                </DialogContentText>}
                <DialogContentText >
                    Are you sure you want to leave this page?
                </DialogContentText>
            </DialogContent>
            <CustomDialogActions>
                <Button onClick={handleCancel} autoFocus> Cancel </Button>
                <Button onClick={handleOk}> Ok </Button>
            </CustomDialogActions>
        </Dialog>
    );
}
