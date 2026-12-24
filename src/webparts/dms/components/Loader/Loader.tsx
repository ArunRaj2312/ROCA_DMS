
import * as React from "react";
import styles from "./Loader.module.scss";

interface ILoaderProps {
    visible: boolean;
    message?: string;
}

const Loader: React.FC<ILoaderProps> = ({
    visible,
    message = "Loading..."
}) => {

    if (!visible) return null;

    return (
        <div className={styles.loaderOverlay}>
            <div className={styles.loaderContent}>
                <div className={styles.spinner}></div>
                <span>{message}</span>
            </div>
        </div>
    );
};

export default Loader;
