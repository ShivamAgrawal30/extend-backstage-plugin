import React, { useState } from 'react';
import {
    Content,
    ContentHeader,
    SupportButton,
    Page
} from '@backstage/core-components';
import { useApi, discoveryApiRef, fetchApiRef } from '@backstage/core-plugin-api';
import { TextField, Button, Grid, Typography  } from '@material-ui/core';
import SearchIcon from '@material-ui/icons/Search';
import { Alert } from '@material-ui/lab';

export const FlowHistoryViewer = () => {
    const discoveryApi = useApi(discoveryApiRef);
    const fetchApi = useApi(fetchApiRef);

    const [runId, setRunId] = useState('');
    const [steps, setSteps] = useState<any[]>([]);
    const [error, setError] = useState<string | null>(null);

    const handleLookup = async () => {
        setError(null);
        setSteps([]);

        try {
            const baseUrl = await discoveryApi.getBaseUrl('onelab-onboarding');
            const res = await fetchApi.fetch(`${baseUrl}/flow-history/${runId}`);
            const data = await res.json();
            setSteps(data.steps);
        } catch (err) {
            setError('Could not fetch flow history');
        }
    };

    return (
        <Page themeId="home">
            <Content>
                <Grid container spacing={2} direction="column">
                    <Grid item style={{
                        backgroundColor: '#ffffff',
                        padding: '24px',
                        borderRadius: '8px',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                        marginBottom: '24px'
                    }}>
                        <Typography variant="h4" style={{ color: '#002147', fontWeight: 600 }}>
                            One!Lab Onboarding History
                        </Typography>
                        <Typography variant="body1" style={{ color: '#FF6F00', marginTop: '8px' }}>
                            Enter a tracking ID below to view the full history of your onboarding flow.
                        </Typography>
                    </Grid>

                    <Grid item>
                        <TextField
                            label="Tracking ID"
                            variant="outlined"
                            fullWidth
                            value={runId}
                            onChange={e => setRunId(e.target.value)}
                            style={{ marginTop: '8px' }}
                        />
                    </Grid>
                    <Grid item>
                        <Button
                            variant="contained"
                            startIcon={<SearchIcon />}
                            style={{ backgroundColor: '#FF6F00', color: '#fff' }}
                            onClick={handleLookup}
                        >
                            Lookup Onboarding History
                        </Button>

                    </Grid>
                    {error && (
                        <Grid item>
                            <Alert severity="error">{error}</Alert>
                        </Grid>
                    )}
                    {steps.length > 0 && (
                        <Grid item>
                            <Typography variant="h6" style={{ color: '#002147' }} >Steps for Run ID: {runId}</Typography>
                            {steps[0]?.metadata && (
                                <Grid item>
                                    <Alert severity="info">
                                        <Typography variant="body2">
                                            <strong>Form Metadata:</strong><br />
                                            Department: {steps[0].metadata.department}<br />
                                            Business Unit: {steps[0].metadata.businessUnit}<br />
                                            Data Services: {steps[0].metadata.dataServices}
                                        </Typography>
                                    </Alert>
                                </Grid>
                            )}
                            {steps.map((step, index) => (
                                <Alert key={index} severity={
                                    step.status === 'succeeded' ? 'success' :
                                        step.status === 'failed' ? 'error' :
                                            step.status === 'in-progress' ? 'warning' : 'info'
                                }>
                                    <Typography variant="body2">
                                        {step.step} — {step.status} @ {new Date(step.updated_at).toLocaleString()}
                                    </Typography>
                                </Alert>
                            ))}
                        </Grid>
                    )}
                </Grid>
            </Content>
        </Page>
    );
};