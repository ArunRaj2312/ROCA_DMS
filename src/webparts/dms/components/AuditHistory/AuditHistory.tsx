
import React, { useEffect, useState } from "react";

import {
    getRequestAuditHistory,
    IAuditLog
} from "../../Services/WorkflowService";

import styles from "./AuditHistory.module.scss";

interface IAuditLogProps {
    requestId: number;
}

const AuditLog: React.FC<IAuditLogProps> = ({ requestId }) => {

    const [auditLogs, setAuditLogs] = useState<IAuditLog[]>([]);
    const [loading, setLoading] = useState<boolean>(false);

    const loadAuditHistory = async (): Promise<void> => {

        try {

            setLoading(true);

            const history = await getRequestAuditHistory(requestId);

            setAuditLogs(history || []);

        } catch (error) {

            console.error("Error loading audit history:", error);

            setAuditLogs([]);

        } finally {

            setLoading(false);
        }
    };

    useEffect(() => {

        if (requestId) {
            void loadAuditHistory();
        }

    }, [requestId]);

    const formatDate = (date: string): string => {

        if (!date) return "-";

        const parsedDate = new Date(date);

        if (isNaN(parsedDate.getTime())) return date;

        return parsedDate.toLocaleString("en-GB", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    return (
        <div className={styles.auditContainer}>

            <h3 className={styles.auditTitle}>
                Audit History
            </h3>

            {loading ? (

                <div className={styles.emptyMessage}>
                    Loading audit history...
                </div>

            ) : auditLogs.length > 0 ? (

                <div className={styles.tableWrapper}>

                    <table className={styles.auditTable}>

                        <thead>
                            <tr>
                                <th>Action</th>
                                <th>User</th>
                                <th>Comments</th>
                                <th>Date</th>
                            </tr>
                        </thead>

                        <tbody>

                            {auditLogs.map((log) => (

                                <tr key={log.Id}>

                                    <td>
                                        <span className={styles.actionText}>
                                            {log.Action || "-"}
                                        </span>
                                    </td>

                                    <td>
                                        <div className={styles.userName}>
                                            {log.UserName || "-"}
                                        </div>

                                        {log.UserEmail && (
                                            <small className={styles.userEmail}>
                                                {log.UserEmail}
                                            </small>
                                        )}
                                    </td>

                                    <td>
                                        {log.Comments || "-"}
                                    </td>

                                    <td className={styles.dateColumn}>
                                        {formatDate(log.Created)}
                                    </td>

                                </tr>

                            ))}

                        </tbody>

                    </table>

                </div>

            ) : (

                <div className={styles.emptyMessage}>
                    No audit history available.
                </div>

            )}

        </div>
    );
};

export default AuditLog;
