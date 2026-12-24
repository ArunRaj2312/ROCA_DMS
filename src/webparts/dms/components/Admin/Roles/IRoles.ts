export interface IRole {
    Id: number;
    Title: string;
}

export interface IRolesState {
    roles: IRole[];
    loading: boolean;
    saving: boolean;
    error: string;
    searchText: string;
    showDialog: boolean;
    roleName: string;
    selectedRoleId: number | null;
}