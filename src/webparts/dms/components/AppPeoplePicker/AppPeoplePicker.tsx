import * as React from "react";
import {
  IPersonaProps,
  NormalPeoplePicker,
  ValidationState,
  PeoplePickerItemSuggestion,
  TooltipHost,
  DirectionalHint,
} from "@fluentui/react";
// import styles from "./AppPeoplePicker.module.scss"// ;
import styles from "../RequestForm/RequestForm.module.scss";
import { Tooltip } from "primereact/tooltip";
// import styles from "./AppPeoplePicker.module.scss";
// ─── Minimal employee shape ──────────────────────────────────────────────────

export interface IPickerEmployee {
  Id: number;
  Title?: string;
  Name?: string;
  Email?: string;
  EmployeeId?: string | number;
}
// ─── Props ───────────────────────────────────────────────────────────────────

export interface IAppPeoplePickerProps {
  /** The currently selected user(s) */
  selectedUsers?: IPickerEmployee[];
  /** Callback when users are selected/removed */
  onChange: (users: IPickerEmployee[]) => void;
  /** Label for the picker */
  titleText?: string;
  /** Maximum number of people that can be selected. Defaults to 1. */
  personSelectionLimit?: number;
  /** Mark the field as required (shows asterisk). */
  isRequired?: boolean;
  /** Validation error message rendered below. */
  errorMessage?: string;
  /** Disables the picker. */
  disabled?: boolean;
  /**
   * Static list of employees to search from.
   * When provided the picker searches locally — no network call needed.
   */
  employees?: IPickerEmployee[];
  /** Custom info tooltip text next to the label */
  infoText?: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const toPersona = (emp: IPickerEmployee): IPersonaProps => {
  const displayName =
    (emp.Name || emp.Title || "").trim() ||
    (emp.Email ? emp.Email.split("@")[0] : "") ||
    `Employee ${emp.Id}`;

  return {
    key: String(emp.Id),
    text: displayName,
    secondaryText: emp.Email,
    showSecondaryText: false,
  };
};

// ─── Component ───────────────────────────────────────────────────────────────

/**
 * A Fluent UI NormalPeoplePicker wired to a local list of employees.
 * Pass the `employees` prop with the list to search from.
 *
 * @example
 * <AppPeoplePicker
 *   titleText="Assigned To"
 *   isRequired
 *   employees={allEmployees}
 *   selectedUsers={selected}
 *   onChange={(users) => setSelected(users)}
 *   errorMessage={errors.assignedTo}
 * />
 */
export const AppPeoplePicker: React.FC<IAppPeoplePickerProps> = ({
  selectedUsers = [],
  onChange,
  titleText = "Select User",
  personSelectionLimit = 1,
  isRequired = false,
  errorMessage = "",
  disabled = false,
  employees = [],
  infoText,
}) => {
  const tooltipIdRef = React.useRef(
    `people-picker-tooltip-${Math.random().toString(36).substring(2, 9)}`,
  );
  // Keep a ref map so we can return the full IPickerEmployee on change
  const employeeMapRef = React.useRef<Map<string, IPickerEmployee>>(new Map());

  React.useEffect(() => {
    employees.forEach((emp) => {
      employeeMapRef.current.set(String(emp.Id), emp);
    });
  }, [employees]);

  const [selectedPersonas, setSelectedPersonas] = React.useState<
    IPersonaProps[]
  >(() => selectedUsers.map(toPersona));

  // Sync external changes (e.g. form load or reset)
  React.useEffect(() => {
    setSelectedPersonas(selectedUsers.map(toPersona));
  }, [selectedUsers]);

  const onResolveSuggestions = (
    filterText: string,
    currentItems?: IPersonaProps[],
  ): IPersonaProps[] => {
    if (!filterText) return [];
    const query = filterText.toLowerCase();
    const currentKeys = (currentItems ?? []).map((p) => p.key);
    return employees
      .filter((emp) => {
        if (currentKeys.includes(String(emp.Id))) return false;
        return (
          (emp.Name || emp.Title)?.toLowerCase().includes(query) ||
          emp.Email?.toLowerCase().includes(query) ||
          String(emp.EmployeeId ?? "")
            .toLowerCase()
            .includes(query)
        );
      })
      .map(toPersona);
  };

  const onSelectionChanged = (items?: IPersonaProps[]): void => {
    const list = items ?? [];
    setSelectedPersonas(list);
    const empList = list.map(
      (p) =>
        employeeMapRef.current.get(String(p.key)) ?? {
          Id: Number(p.key),
          Title: p.text,
          Email: p.secondaryText,
        },
    );
    onChange(empList);
  };

  return (
    <div
      className={`${styles.peoplePickerWrapper} ${selectedPersonas.length > 2 ? styles.hasMultiple : ""}`}
    >
      {titleText && (
        <label
          className={styles.pickerLabel}
          style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
        >
          {/* <span>{titleText}</span> */}
          {/* {isRequired && <span style={{ color: "#d32f2f" }}>*</span>} */}
          {infoText && (
            <>
              <span
                className={tooltipIdRef.current}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  cursor: "pointer",
                }}
              >
                <i
                  className="pi pi-info-circle"
                  style={{ color: "#307a8a", fontSize: "14px" }}
                />
              </span>
              <Tooltip
                target={`.${tooltipIdRef.current}`}
                position="right"
                className={styles.infoTooltip}
              >
                {infoText}
              </Tooltip>
            </>
          )}
        </label>
      )}
      <NormalPeoplePicker
        onResolveSuggestions={onResolveSuggestions}
        selectedItems={selectedPersonas}
        onChange={onSelectionChanged}
        itemLimit={personSelectionLimit}
        disabled={disabled}
        onRenderSuggestionsItem={(personaProps, suggestionsProps) => {
          const tooltipContent = personaProps.secondaryText
            ? `${personaProps.text} (${personaProps.secondaryText})`
            : personaProps.text;
          return (
            <TooltipHost
              content={tooltipContent}
              directionalHint={DirectionalHint.rightCenter}
            >
              <PeoplePickerItemSuggestion
                personaProps={personaProps}
                suggestionsProps={suggestionsProps}
              />
            </TooltipHost>
          );
        }}
        pickerSuggestionsProps={{
          suggestionsHeaderText: "Matching Users",
          noResultsFoundText: "No user found",
        }}
        inputProps={{
  placeholder: "Search...",
  "aria-label": titleText,
  onKeyDown: (event) => {
    if (
      event.key === "Enter" &&
      !event.currentTarget.value.trim()
    ) {
      event.preventDefault();
      event.stopPropagation();
    }
  },
}}
        resolveDelay={200}
        onValidateInput={() => ValidationState.valid}
      />
      {errorMessage && (
        <span className={styles.errorMessage}>{errorMessage}</span>
      )}
    </div>
  );
};

export default AppPeoplePicker;
