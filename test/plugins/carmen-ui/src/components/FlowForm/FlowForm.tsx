import React, { useState } from 'react';
import { Content, ContentHeader, SupportButton, Page } from '@backstage/core-components';
import { TextField, Button, Grid, Typography } from '@material-ui/core';
import { useNavigate } from 'react-router-dom';

export const FlowForm = () => {
    const [department, setDepartment] = useState('');
    const [businessUnit, setBusinessUnit] = useState('');
    const [dataServices, setDataServices] = useState('');
    const navigate = useNavigate();

    const handleSubmit = () => {
        const formData = { department, businessUnit, dataServices };
        navigate('/onelab-onboarding/flow', { state: formData });
    };

    return (
        <Page themeId="home">
            <Content>
                <Grid container direction="column" spacing={2}>
                    {/* 🔶 White Banner */}
                    <Grid item style={{ backgroundColor: '#ffffff', padding: '24px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                        <Typography variant="h4" style={{ color: '#002147', fontWeight: 600 }}>
                            Welcome to One!Lab Onboarding
                        </Typography>
                        <Typography variant="body1" style={{ color: '#FF6F00', marginTop: '8px' }}>
                            Please fill out the form below to begin your journey.
                        </Typography>
                    </Grid>


                    <Grid item>
                        <TextField
                            label="Department"
                            fullWidth
                            value={department}
                            onChange={e => setDepartment(e.target.value)}
                        />
                    </Grid>
                    <Grid item>
                        <TextField
                            label="Business Unit"
                            fullWidth
                            value={businessUnit}
                            onChange={e => setBusinessUnit(e.target.value)}
                        />
                    </Grid>
                    <Grid item>
                        <TextField
                            label="Data Services"
                            fullWidth
                            value={dataServices}
                            onChange={e => setDataServices(e.target.value)}
                        />
                    </Grid>
                    <Grid item>
                        <Button variant="contained" style={{ backgroundColor: '#FF6F00', color: '#fff' }} onClick={handleSubmit}>
                            Submit
                        </Button>
                    </Grid>
                </Grid>
            </Content>
        </Page>
    );
};