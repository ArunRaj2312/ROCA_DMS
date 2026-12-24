
export interface INatureOfService {
    Id: number;
    Title: string;
}

export interface INatureOfServiceState {
    natureOfServices: INatureOfService[];
    loading: boolean;
    saving: boolean;
    searchText: string;
    showDialog: boolean;
    natureOfServiceName: string;
    selectedNatureOfServiceId: number | null;
}
