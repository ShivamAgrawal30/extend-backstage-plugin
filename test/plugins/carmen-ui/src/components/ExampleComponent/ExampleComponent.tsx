// import React, { useState, useEffect } from 'react';
// import {
//   Page,
//   Header,
//   Content,
//   ContentHeader,
//   HeaderLabel,
//   SupportButton,
// } from '@backstage/core-components';
// import { useLocation, useNavigate } from 'react-router-dom';
// import { useApi, discoveryApiRef, fetchApiRef } from '@backstage/core-plugin-api';
// import { Button, Grid, Typography, Fade, TextField } from '@material-ui/core';
// import { Alert } from '@material-ui/lab';
// import CheckCircleIcon from '@material-ui/icons/CheckCircle';
// import ErrorIcon from '@material-ui/icons/Error';
// import HourglassEmptyIcon from '@material-ui/icons/HourglassEmpty';
// import AutorenewIcon from '@material-ui/icons/Autorenew';
// import { Link } from 'react-router-dom';

// type StatusEntry = {
//   status: string;
//   timestamp: string;
// };

// export const ExampleComponent = () => {
//   const location = useLocation();
//   const formData = location.state || {};
//   const discoveryApi = useApi(discoveryApiRef);
//   const fetchApi = useApi(fetchApiRef);
//   const navigate = useNavigate();

//   const [hasTriggered, setHasTriggered] = useState(false);
//   const [department, setDepartment] = useState(formData.department || '');
//   const [businessUnit, setBusinessUnit] = useState(formData.businessUnit || '');
//   const [dataServices, setDataServices] = useState(formData.dataServices || '');

//   const [runId, setRunId] = useState<string | null>(null);

//   const [healthTrail, setHealthTrail] = useState<StatusEntry[]>([]);
//   const [api2Trail, setApi2Trail] = useState<StatusEntry[]>([]);
//   const [isPolling, setIsPolling] = useState(false);
//   const [error, setError] = useState<string | null>(null);

//   useEffect(() => {
//     if (
//       formData.department &&
//       formData.businessUnit &&
//       formData.dataServices &&
//       !hasTriggered &&
//       !runId &&
//       !isPolling
//     ) {
//       setHasTriggered(true);
//       handleSubmit();

//       // ✅ Clear location.state to prevent retrigger on back navigation
//       navigate('/onelab-onboarding/flow', { replace: true });
//     }
//   }, []);

//   const getTimestamp = () => new Date().toLocaleTimeString();

//   const appendStatus = (trail: StatusEntry[], status: string) =>
//     trail.length === 0 || trail[trail.length - 1].status !== status
//       ? [...trail, { status, timestamp: getTimestamp() }]
//       : trail;

//   const pollStep = async (step: string): Promise<string> => {
//     const baseUrl = await discoveryApi.getBaseUrl('onelab-onboarding');
//     const res = await fetchApi.fetch(`${baseUrl}/status/${step}`);
//     const data = await res.json();
//     return data.status;
//   };

//   const handleSubmit = async () => {
//     setHealthTrail([{ status: 'pending', timestamp: getTimestamp() }]);
//     setApi2Trail([{ status: 'Not started', timestamp: getTimestamp() }]);
//     setError(null);
//     setIsPolling(true);
//     setRunId(null); // reset previous runId

//     try {
//       const baseUrl = await discoveryApi.getBaseUrl('onelab-onboarding');
//       const res = await fetchApi.fetch(`${baseUrl}/start-flow`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ department, businessUnit, dataServices }),
//       });

//       const data = await res.json();
//       setRunId(data.runId); // ✅ capture the runId
//     } catch (err) {
//       setError('Unable to start onboarding flow. Please try again or contact support.');
//       setIsPolling(false);
//     }
//   };

//   useEffect(() => {
//     if (!isPolling) return;

//     const pollHealthCheck = async () => {
//       let status = 'pending';
//       while (status !== 'succeeded' && status !== 'failed') {
//         try {
//           status = await pollStep('request-approval');
//           setHealthTrail(prev => appendStatus(prev, status));
//           await new Promise(resolve => setTimeout(resolve, 1000));
//         } catch (err) {
//           setError('Something went wrong while checking API approval status.');
//           setIsPolling(false);
//           return;
//         }
//       }

//       if (status === 'succeeded') {
//         pollApi2Call();
//       } else {
//         setError('API approval was not granted. Onboarding flow has been terminated.');
//         setIsPolling(false);
//       }
//     };

//     const pollApi2Call = async () => {
//       let status = 'pending';
//       setApi2Trail([{ status: 'pending', timestamp: getTimestamp() }]);
//       while (status !== 'succeeded' && status !== 'failed') {
//         try {
//           status = await pollStep('infra-provisioning');
//           setApi2Trail(prev => appendStatus(prev, status));
//           await new Promise(resolve => setTimeout(resolve, 1000));
//         } catch (err) {
//           setError('Unable to verify infrastructure provisioning status.');
//           setIsPolling(false);
//           return;
//         }
//       }

//       setIsPolling(false);
//     };

//     pollHealthCheck();
//   }, [isPolling]);

//   const getIcon = (status: string) => {
//     switch (status) {
//       case 'succeeded':
//         return <CheckCircleIcon style={{ color: 'green', marginRight: 8 }} />;
//       case 'failed':
//         return <ErrorIcon style={{ color: 'red', marginRight: 8 }} />;
//       case 'in-progress':
//         return <AutorenewIcon style={{ color: 'orange', marginRight: 8 }} />;
//       case 'pending':
//         return <HourglassEmptyIcon style={{ color: 'gray', marginRight: 8 }} />;
//       default:
//         return null;
//     }
//   };

//   const renderTrail = (label: string, trail: StatusEntry[]) => (
//     <Grid item>
//       <Typography variant="h6">{label}</Typography>
//       {trail.length === 0 ? (
//         <Alert severity="info">
//           <Typography variant="body2">Not started</Typography>
//         </Alert>
//       ) : (
//         trail.map((entry, index) => {
//           const severity =
//             entry.status === 'succeeded' ? 'success' :
//               entry.status === 'failed' ? 'error' :
//                 entry.status === 'in-progress' ? 'warning' :
//                   entry.status === 'pending' ? 'info' : 'info';

//           return (
//             <Fade in key={index} timeout={500}>
//               <Alert severity={severity}>
//                 <Grid container alignItems="center">
//                   {getIcon(entry.status)}
//                   <Typography variant="body2">
//                     {entry.status} @ {entry.timestamp}
//                   </Typography>
//                 </Grid>
//               </Alert>
//             </Fade>
//           );
//         })
//       )}
//     </Grid>
//   );

//   return (
//     <Page themeId="home">
//       {/* <Header
//         title="User Onboarding Journey"
//         subtitle="Track the progress of your onboarding steps"
//       >
//         <HeaderLabel label="Owner" value="Team X" />
//         <HeaderLabel label="Lifecycle" value="Alpha" />
//       </Header> */}
//       <Content>
//         <Grid container direction="column" spacing={3}>
//           {/* 🔶 White Banner */}
//           <Grid
//             item
//             style={{
//               backgroundColor: '#ffffff',
//               padding: '24px',
//               borderRadius: '8px',
//               boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
//             }}
//           >
//             <Typography variant="h4" style={{ color: '#002147', fontWeight: 600 }}>
//               One!Lab Onboarding Tracker
//             </Typography>
//             <Typography variant="body1" style={{ color: '#FF6F00', marginTop: '8px' }}>
//               Monitor your onboarding steps as they progress through approvals and provisioning.
//             </Typography>
//           </Grid>

//           {/* 🔽 Section Header */}
//           <Grid item>
//             <ContentHeader title="Onboarding Progress">
//               <SupportButton>
//                 This journey includes requesting API access and provisioning infrastructure. Once
//                 started, progress will be tracked automatically.
//               </SupportButton>
//             </ContentHeader>
//           </Grid>

//           {/* 🔽 Action Buttons */}
//           <Grid item>
//             {!formData.department && (
//               <Button
//                 variant="contained"
//                 style={{ backgroundColor: '#FF6F00', color: '#fff' }}
//                 onClick={handleSubmit}
//                 disabled={isPolling}
//               >
//                 Begin Onboarding
//               </Button>
//             )}
//             <Button
//               component={Link}
//               to="/onelab-onboarding/history"
//               variant="outlined"
//               style={{ borderColor: '#FF6F00', color: '#FF6F00', marginLeft: '12px' }}
//             >
//               Onboarding History
//             </Button>
//           </Grid>

//           {/* 🔽 Tracking Info */}
//           {runId && (
//             <Grid item>
//               <Alert severity="info">
//                 <Typography variant="body2">
//                   Tracking ID: <strong>{runId}</strong>
//                   <br />
//                   Department: {department}
//                   <br />
//                   Business Unit: {businessUnit}
//                   <br />
//                   Data Services: {dataServices}
//                 </Typography>
//               </Alert>
//             </Grid>
//           )}

//           {/* 🔽 Welcome Message */}
//           <Grid item>
//             <Typography variant="body1" style={{ color: '#565A6E' }}>
//               Welcome to your onboarding journey. Below you'll see each step progress through approval
//               and provisioning.
//             </Typography>
//           </Grid>

//           {/* 🔽 Step Trails */}
//           {renderTrail('Request API Approval', healthTrail)}
//           {renderTrail('Request Infra Provisioning', api2Trail)}

//           {/* 🔽 Error Message */}
//           {error && (
//             <Grid item>
//               <Alert severity="error">{error}</Alert>
//             </Grid>
//           )}
//         </Grid>
//       </Content>
//     </Page>
//   );
// };

import React, { useState, useEffect } from 'react';
import {
  Page,
  Header,
  Content,
  ContentHeader,
  HeaderLabel,
  SupportButton,
} from '@backstage/core-components';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApi, discoveryApiRef, fetchApiRef } from '@backstage/core-plugin-api';
import { Button, Grid, Typography, Fade, TextField } from '@material-ui/core';
import { Alert } from '@material-ui/lab';
import CheckCircleIcon from '@material-ui/icons/CheckCircle';
import ErrorIcon from '@material-ui/icons/Error';
import HourglassEmptyIcon from '@material-ui/icons/HourglassEmpty';
import AutorenewIcon from '@material-ui/icons/Autorenew';
import { Link } from 'react-router-dom';
import { Stepper, Step, StepLabel } from '@material-ui/core';
import { StepIconProps } from '@material-ui/core/StepIcon';

type StatusEntry = {
  status: string;
  timestamp: string;
};

export const ExampleComponent = () => {
  const location = useLocation();
  const formData = location.state || {};
  const discoveryApi = useApi(discoveryApiRef);
  const fetchApi = useApi(fetchApiRef);
  const navigate = useNavigate();

  const [hasTriggered, setHasTriggered] = useState(false);
  const [department, setDepartment] = useState(formData.department || '');
  const [businessUnit, setBusinessUnit] = useState(formData.businessUnit || '');
  const [dataServices, setDataServices] = useState(formData.dataServices || '');

  const [runId, setRunId] = useState<string | null>(null);

  const [healthTrail, setHealthTrail] = useState<StatusEntry[]>([]);
  const [api2Trail, setApi2Trail] = useState<StatusEntry[]>([]);
  const [isPolling, setIsPolling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (
      formData.department &&
      formData.businessUnit &&
      formData.dataServices &&
      !hasTriggered &&
      !runId &&
      !isPolling
    ) {
      setHasTriggered(true);
      handleSubmit();

      // ✅ Clear location.state to prevent retrigger on back navigation
      navigate('/onelab-onboarding/flow', { replace: true });
    }
  }, []);

  const getTimestamp = () => new Date().toLocaleTimeString();

  const appendStatus = (trail: StatusEntry[], status: string) =>
    trail.length === 0 || trail[trail.length - 1].status !== status
      ? [...trail, { status, timestamp: getTimestamp() }]
      : trail;

  const pollStep = async (step: string): Promise<string> => {
    const baseUrl = await discoveryApi.getBaseUrl('onelab-onboarding');
    const res = await fetchApi.fetch(`${baseUrl}/status/${step}`);
    const data = await res.json();
    return data.status;
  };

  const handleSubmit = async () => {
    setHealthTrail([{ status: 'pending', timestamp: getTimestamp() }]);
    setApi2Trail([{ status: 'Not started', timestamp: getTimestamp() }]);
    setError(null);
    setIsPolling(true);
    setRunId(null); // reset previous runId

    try {
      const baseUrl = await discoveryApi.getBaseUrl('onelab-onboarding');
      const res = await fetchApi.fetch(`${baseUrl}/start-flow`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ department, businessUnit, dataServices }),
      });

      const data = await res.json();
      setRunId(data.runId); // ✅ capture the runId
    } catch (err) {
      setError('Unable to start onboarding flow. Please try again or contact support.');
      setIsPolling(false);
    }
  };

  useEffect(() => {
    if (!isPolling) return;

    const pollHealthCheck = async () => {
      let status = 'pending';
      while (status !== 'succeeded' && status !== 'failed') {
        try {
          status = await pollStep('request-approval');
          setHealthTrail(prev => appendStatus(prev, status));
          await new Promise(resolve => setTimeout(resolve, 1000));
        } catch (err) {
          setError('Something went wrong while checking API approval status.');
          setIsPolling(false);
          return;
        }
      }

      if (status === 'succeeded') {
        pollApi2Call();
      } else {
        setError('API approval was not granted. Onboarding flow has been terminated.');
        setIsPolling(false);
      }
    };

    const pollApi2Call = async () => {
      let status = 'pending';
      setApi2Trail([{ status: 'pending', timestamp: getTimestamp() }]);
      while (status !== 'succeeded' && status !== 'failed') {
        try {
          status = await pollStep('infra-provisioning');
          setApi2Trail(prev => appendStatus(prev, status));
          await new Promise(resolve => setTimeout(resolve, 1000));
        } catch (err) {
          setError('Unable to verify infrastructure provisioning status.');
          setIsPolling(false);
          return;
        }
      }

      setIsPolling(false);
    };

    pollHealthCheck();
  }, [isPolling]);

  const getIcon = (status: string) => {
    switch (status) {
      case 'succeeded':
        return <CheckCircleIcon style={{ color: 'green', marginRight: 8 }} />;
      case 'failed':
        return <ErrorIcon style={{ color: 'red', marginRight: 8 }} />;
      case 'in-progress':
        return <AutorenewIcon style={{ color: 'orange', marginRight: 8 }} />;
      case 'pending':
        return <HourglassEmptyIcon style={{ color: 'gray', marginRight: 8 }} />;
      default:
        return null;
    }
  };
  const getLatestStatus = (trail: StatusEntry[]) =>
    trail.length > 0 ? trail[trail.length - 1].status : 'Not started';

  const getStepProps = (status: string) => {
    return {
      completed: status === 'succeeded',
      error: status === 'failed',
    };
  };
  const renderTrail = (label: string, trail: StatusEntry[]) => (
    <Grid item>
      <Typography variant="h6">{label}</Typography>
      {trail.length === 0 ? (
        <Alert severity="info">
          <Typography variant="body2">Not started</Typography>
        </Alert>
      ) : (
        trail.map((entry, index) => {
          const severity =
            entry.status === 'succeeded' ? 'success' :
              entry.status === 'failed' ? 'error' :
                entry.status === 'in-progress' ? 'warning' :
                  entry.status === 'pending' ? 'info' : 'info';

          return (
            <Fade in key={index} timeout={500}>
              <Alert severity={severity}>
                <Grid container alignItems="center">
                  {getIcon(entry.status)}
                  <Typography variant="body2">
                    {entry.status} @ {entry.timestamp}
                  </Typography>
                </Grid>
              </Alert>
            </Fade>
          );
        })
      )}
    </Grid>
  );

  return (
    <Page themeId="home">
      {/* <Header
        title="User Onboarding Journey"
        subtitle="Track the progress of your onboarding steps"
      >
        <HeaderLabel label="Owner" value="Team X" />
        <HeaderLabel label="Lifecycle" value="Alpha" />
      </Header> */}
      <Content>
        <Grid container direction="column" spacing={3}>
          {/* 🔶 White Banner */}
          <Grid
            item
            style={{
              backgroundColor: '#ffffff',
              padding: '24px',
              borderRadius: '8px',
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            }}
          >
            <Typography variant="h4" style={{ color: '#002147', fontWeight: 600 }}>
              One!Lab Onboarding Tracker
            </Typography>
            <Typography variant="body1" style={{ color: '#FF6F00', marginTop: '8px' }}>
              Monitor your onboarding steps as they progress through approvals and provisioning.
            </Typography>
          </Grid>

          {/* 🔽 Section Header */}
          <Grid item>
            <ContentHeader title="Onboarding Progress">
              <SupportButton>
                This journey includes requesting API access and provisioning infrastructure. Once
                started, progress will be tracked automatically.
              </SupportButton>
            </ContentHeader>
          </Grid>

          {/* 🔽 Action Buttons */}
          <Grid item>
            {!formData.department && (
              <Button
                variant="contained"
                style={{ backgroundColor: '#FF6F00', color: '#fff' }}
                onClick={handleSubmit}
                disabled={isPolling}
              >
                Begin Onboarding
              </Button>
            )}
            <Button
              component={Link}
              to="/onelab-onboarding/history"
              variant="outlined"
              style={{ borderColor: '#FF6F00', color: '#FF6F00', marginLeft: '12px' }}
            >
              Onboarding History
            </Button>
          </Grid>

          {/* 🔽 Tracking Info */}
          {runId && (
            <Grid item>
              <Alert severity="info">
                <Typography variant="body2">
                  Tracking ID: <strong>{runId}</strong>
                  <br />
                  Department: {department}
                  <br />
                  Business Unit: {businessUnit}
                  <br />
                  Data Services: {dataServices}
                </Typography>
              </Alert>
            </Grid>
          )}

          {/* 🔽 Welcome Message */}
          <Grid item>
            <Typography variant="body1" style={{ color: '#565A6E' }}>
              Welcome to your onboarding journey. Below you'll see each step progress through approval
              and provisioning.
            </Typography>
          </Grid>

          {/* 🔽 Step Trails */}
          <Grid item>
            <Stepper alternativeLabel>
              {[
                {
                  label: 'Request API Approval',
                  status: getLatestStatus(healthTrail),
                },
                {
                  label: 'Request Infra Provisioning',
                  status: getLatestStatus(api2Trail),
                },
              ].map((step, index) => (
                <Step key={index} {...getStepProps(step.status)}>
                  <StepLabel>{`${step.label} — ${step.status}`}</StepLabel>
                </Step>
              ))}
            </Stepper>
          </Grid>

          {/* 🔽 Error Message */}
          {error && (
            <Grid item>
              <Alert severity="error">{error}</Alert>
            </Grid>
          )}
        </Grid>
      </Content>
    </Page>
  );
};