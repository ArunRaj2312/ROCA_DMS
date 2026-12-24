import { WebPartContext } from "@microsoft/sp-webpart-base";

export interface IDmsProps {
  description: string;
  isDarkTheme: boolean;
  environmentMessage: string;
  userDisplayName: string;
  context:WebPartContext;
}
