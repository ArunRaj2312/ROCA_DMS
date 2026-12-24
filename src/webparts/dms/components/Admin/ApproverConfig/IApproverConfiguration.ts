import { IPickerEmployee } from "../../AppPeoplePicker/AppPeoplePicker";

export interface IApproverConfiguration {
    Id: number;
    RoleId: number;
    RoleTitle: string;
    Users: IPickerEmployee[];
}

export interface IApproverConfigurationState {
    configurations: IApproverConfiguration[];
    roles: any[];
    employeeOptions: IPickerEmployee[];

    loading: boolean;
    saving: boolean;
    error: string;

    searchText: string;

    showDialog: boolean;
    selectedRoleId: number | null;
    selectedUsers: IPickerEmployee[];

    selectedConfigId: number | null;
}