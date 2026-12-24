
import React, { useEffect, useState, useRef } from "react";

import { Dialog } from "primereact/dialog";
import { InputTextarea } from "primereact/inputtextarea";
import { Button } from "primereact/button";
import { Toast } from "primereact/toast";

import styles from "./ReopenPopup.module.scss";

interface IReopenPopupProps {
    visible: boolean;
    loading?: boolean;
    onCancel: () => void;
    onConfirm: (comments: string) => Promise<void>;
}

const ReopenPopup: React.FC<IReopenPopupProps> = ({
    visible,
    loading = false,
    onCancel,
    onConfirm
}) => {
    const [comments, setComments] = useState<string>("");

    const toast = useRef<Toast>(null);

    useEffect(() => {
        if (visible) {
            setComments("");
        }
    }, [visible]);

    const handleConfirm = (): void => {
        if (!comments.trim()) {
            toast.current?.show({
                severity: "warn",
                summary: "Comments Required",
                detail: "Please enter a reason for reopening this request.",
                life: 3000
            });

            return;
        }

      void  onConfirm(comments.trim());
    };

    useEffect(() => {

        // Load Poppins Font
        const fontLink = document.createElement("link");

        fontLink.href =
            "https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap";

        fontLink.rel = "stylesheet";

        document.head.appendChild(fontLink);

        return () => {
            document.head.removeChild(fontLink);
        };

    }, []);

    return (
        <>
            <Toast
                ref={toast}
                position="top-right"
            />

            <Dialog
                header="Reopen Request"
                visible={visible}
                onHide={() => {
                    if (!loading) {
                        onCancel();
                    }
                }}
                modal
                draggable={false}
                closable={!loading}
                className={styles.reopenDialog}
                style={{ width: "450px", maxWidth: "95vw" }}
                footer={
                    <div className={styles.footer}>
                        <Button
                            type="button"
                            label="Cancel"
                            className={styles.cancelButton}
                            outlined
                            disabled={loading}
                            onClick={onCancel}
                        />

                        <Button
                            type="button"
                            label="Reopen"
                            className={styles.reopenButton}
                            icon="pi pi-refresh"
                            loading={loading}
                            disabled={loading}
                            onClick={handleConfirm}
                        />
                    </div>
                }
            >
                <div className={styles.content}>
                    <label htmlFor="reopenComments">
                        Reason for reopening <span>*</span>
                    </label>

                    <InputTextarea
                        id="reopenComments"
                        value={comments}
                        onChange={e => setComments(e.target.value)}
                        rows={5}
                        autoResize
                        placeholder="Enter the reason for reopening this request..."
                        className={styles.textarea}
                        disabled={loading}
                    />
                </div>
            </Dialog>
        </>
    );
};

export default ReopenPopup;
