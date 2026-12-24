import * as React from "react";
import styles from "./NoAcess.module.scss"

const NoAccess: React.FC = () => {
    return (
        <div className={styles.noAccessContainer}>
            <div className={styles.noAccessCard}>
                <div className={styles.iconContainer}>
                    <i className="pi pi-lock" />
                </div>

                <h2>Access Denied</h2>

                <p>
                    You don't have permission to access this application.
                    Please contact your administrator for assistance.
                </p>

                <span className={styles.errorCode}>
                    Error Code: 403
                </span>
            </div>
        </div>
    );
};

export default NoAccess;