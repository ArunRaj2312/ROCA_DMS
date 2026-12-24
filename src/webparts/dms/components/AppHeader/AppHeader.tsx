import React from "react";
import styles from "./AppHeader.module.scss";


// const logo = require("../../assets/logo.png");
 import logo from "../../assets/logo.png"

const AppHeader: React.FC = () => (
    <header className={styles.header}>
        <div className={styles.titleGroup}>
            <span className={styles.accent} />
            <h1 className={styles.title}>DMS-Agreement</h1>
        </div>

        <img className={styles.logo} src={logo} alt="Roca Group" />
    </header>
);

export default AppHeader;