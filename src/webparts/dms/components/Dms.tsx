import * as React from 'react';
// import styles from './Dms.module.scss';
import type { IDmsProps } from './IDmsProps';
import { escape } from '@microsoft/sp-lodash-subset';
import welcomeDark from '../assets/welcome-dark.png';
import welcomeLight from '../assets/welcome-light.png';
import MainComponent from './MainComponent';
import Dashboard from './Dashboard/Dashboard';
import RequestForm from './RequestForm/RequestForm';
import ViewForm from './ViewForm/ViewForm';

import "../../../Shared/Styles/style.css";
import Roles from './Admin/Roles/Roles';
import NatureOfService from './Admin/NatureOfService/NatureOfService';
import ApproverConfiguration from './Admin/ApproverConfig/ApproverConfiguration';
import Navigations from './Navigation/Navigations';

export default class Dms extends React.Component<IDmsProps> {
  public render(): React.ReactElement<IDmsProps> {
    const {
      description,
      isDarkTheme,
      environmentMessage,
      userDisplayName
    } = this.props;

    return (
      <div>

        {/* <ApproverConfiguration/> */}
       {/* <NatureOfService/> */}
       {/* <Roles/> */}
        {/* <Dashboard/> */}
        {/* <RequestForm/> */}
        {/* <Navigations/> */}

        <MainComponent/>

       {/* <ViewForm requestId={0} onClose={function (): void {
          throw new Error('Function not implemented.');
        } }/> */}

       
      </div>
    );
  }
}
