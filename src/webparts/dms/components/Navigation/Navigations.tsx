
import * as React from "react";
import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";

import {
    Settings,
    ChevronDown,
    ChevronLeft,
    ClipboardList,
    Layers,
    Server,
    UserCheck,
    Send,
    Briefcase,
    RotateCcw,
    Plus
} from "lucide-react";

import styles from "./Navigations.module.scss";

import {
    IUserNavigationAccess
} from "../../Services/ManagementService";

interface INavigationsProps {
    access: IUserNavigationAccess;
    onNewRequest: () => void;
}

const menuSections = [
    {
        title: "Administration",
        icon: Settings,
        items: [
            {
                label: "All Request",
                path: "/admin/all-requests",
                icon: ClipboardList
            },
            {
                label: "Nature of Service",
                path: "/admin/nature-of-service",
                icon: Layers
            },
            {
                label: "Roles",
                path: "/admin/roles",
                icon: Server
            },
            {
                label: "Approver Configuration",
                path: "/admin/approver-config",
                icon: UserCheck
            }
        ]
    },
    {
        title: "Initiator",
        icon: Send,
        items: [
            {
                label: "All Requests",
                path: "/initiator/all-requests",
                icon: ClipboardList
            },
            {
                label: "Reopened Requests",
                path: "/initiator/reopened-requests",
                icon: RotateCcw
            }
        ]
    },
    {
        title: "Management",
        icon: Briefcase,
        items: [
            {
                label: "All Requests",
                path: "/management/all-requests",
                icon: ClipboardList
            },
            {
                label: "Reopened Requests",
                path: "/management/reopened-requests",
                icon: RotateCcw
            }
        ]
    }
];

const Navigations: React.FC<INavigationsProps> = ({
    access,
    onNewRequest,
    
}) => {

    const [collapsed, setCollapsed] = useState(false);

    const [openSections, setOpenSections] = useState<
        Record<string, boolean>
    >({
        Initiator: true,
        Management: true,
        Administration: true
    });

    // Load Poppins font
    useEffect(() => {

        const fontLink = document.createElement("link");

        fontLink.href =
            "https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap";

        fontLink.rel = "stylesheet";

        document.head.appendChild(fontLink);

        return () => {
            if (document.head.contains(fontLink)) {
                document.head.removeChild(fontLink);
            }
        };

    }, []);

    // Toggle sidebar section
    const toggleSection = (title: string): void => {

        setOpenSections(prev => ({
            ...prev,
            [title]: !prev[title]
        }));

    };

    // Display only the sections available to the current user
    const visibleSections = menuSections.filter(section => {

        switch (section.title) {

            case "Administration":
                return access.isAdmin;

            case "Initiator":
                return access.isInitiator;

            case "Management":
                return access.isManagement;

            default:
                return false;
        }

    });

    return (

        <aside
            className={`${styles.sidebar} ${
                collapsed ? styles.collapsed : ""
            }`}
        >

            {/* COLLAPSE / EXPAND BUTTON */}

            <button
                type="button"
                className={styles.collapseBtn}
                onClick={() => setCollapsed(prev => !prev)}
                aria-label="Toggle sidebar"
                title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
                <ChevronLeft
                    size={20}
                    style={{
                        transform: collapsed
                            ? "rotate(180deg)"
                            : "rotate(0deg)",
                        transition: "transform 0.3s ease"
                    }}
                />
            </button>

            {/* NEW REQUEST BUTTON */}

            {access.isInitiator && (

                <button
                    type="button"
                    onClick={onNewRequest}
                    title="New Request"
                    aria-label="New Request"
                    className={styles.newRequestButton}
                    style={{
                        justifyContent: collapsed
                            ? "center"
                            : "flex-start"
                    }}
                >

                    <span className={styles.newRequestIcon}>
                        <Plus size={18} strokeWidth={2.5} />
                    </span>

                    {!collapsed && (
                        <span>
                            New Request
                        </span>
                    )}

                </button>

            )}

            {/* NAVIGATION ITEMS */}

            {collapsed ? (

                <nav className={styles.collapsedNav}>

                    {visibleSections.map(({ title, items }) => (

                        items.map(({ label, path, icon: Icon }) => (

                            <NavLink
                                key={path}
                                to={path}
                                title={`${title} - ${label}`}
                                aria-label={`${title} - ${label}`}
                                className={({ isActive }) =>
                                    `${styles.collapsedItem} ${
                                        isActive
                                            ? styles.active
                                            : ""
                                    }`
                                }
                            >
                                <Icon size={20} />
                            </NavLink>

                        ))

                    ))}

                </nav>

            ) : (

                visibleSections.map(
                    ({ title, icon: SectionIcon, items }) => (

                        <div
                            key={title}
                            className={styles.section}
                        >

                            {/* SECTION HEADER */}

                            <button
                                type="button"
                                className={styles.menuHeader}
                                onClick={() => toggleSection(title)}
                                aria-expanded={!!openSections[title]}
                                title={title}
                            >

                                <SectionIcon size={20} />

                                <span className={styles.label}>
                                    {title}
                                </span>

                                <ChevronDown
                                    size={18}
                                    className={`${styles.arrow} ${
                                        openSections[title]
                                            ? styles.open
                                            : ""
                                    }`}
                                />

                            </button>

                            {/* SUBMENU */}

                            {openSections[title] && (

                                <nav className={styles.submenu}>

                                    {items.map(
                                        ({ label, path, icon: Icon }) => (

                                            <NavLink
                                                key={path}
                                                to={path}
                                                title={`${title} - ${label}`}
                                                className={({ isActive }) =>
                                                    `${styles.menuItem} ${
                                                        isActive
                                                            ? styles.active
                                                            : ""
                                                    }`
                                                }
                                            >

                                                <Icon size={18} />

                                                <span className={styles.label}>
                                                    {label}
                                                </span>

                                            </NavLink>

                                        )
                                    )}

                                </nav>

                            )}

                        </div>

                    )
                )

            )}

        </aside>

    );
};

export default Navigations;
