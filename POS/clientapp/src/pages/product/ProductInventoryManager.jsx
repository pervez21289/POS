import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import {
    Box, Typography, TextField, Button, Paper, Divider, Alert, CircularProgress,
    Stack, IconButton, ToggleButton, ToggleButtonGroup, Chip
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { useDispatch } from 'react-redux';
import { useAdjustStockMutation, useGetInventoryLogsQuery } from '../../services/productApi';
import { openDrawer } from './../../store/reducers/drawer';

const REASONS = {
    add: ['Purchase received', 'Customer return', 'Count correction'],
    remove: ['Damaged', 'Expired', 'Count correction']
};

const ProductInventoryManager = ({ product }) => {
    const [mode, setMode] = useState('add');
    const [quantity, setQuantity] = useState('');
    const [reason, setReason] = useState('');
    const [stock, setStock] = useState(Number(product?.stock) || 0);
    const [message, setMessage] = useState(null);
    const [adjustStock, { isLoading: isAdjusting }] = useAdjustStockMutation();
    const { data: logs = [], isLoading: isLogsLoading, isError, refetch } = useGetInventoryLogsQuery(product?.productID);
    const dispatch = useDispatch();

    // Reset when the drawer is reused for another product
    useEffect(() => {
        setStock(Number(product?.stock) || 0);
        setQuantity('');
        setReason('');
        setMessage(null);
    }, [product?.productID]);

    const units = Math.abs(parseInt(quantity, 10) || 0);
    const change = mode === 'add' ? units : -units;
    const close = () => dispatch(openDrawer({ drawerOpen: false }));

    const handleAdjust = async (e) => {
        e.preventDefault();
        setMessage(null);
        if (!units || !reason.trim()) {
            setMessage({ severity: 'error', text: 'Enter a quantity above 0 and a reason.' });
            return;
        }
        try {
            await adjustStock({ productId: product?.productID, data: { quantity: change, reason: reason.trim() } }).unwrap();
            setStock((s) => s + change);
            setMessage({ severity: 'success', text: 'Stock updated' });
            setQuantity('');
            setReason('');
            refetch();
        } catch {
            setMessage({ severity: 'error', text: 'Could not update stock. Try again.' });
        }
    };

    return (
        <Box sx={{ width: '100%', maxWidth: 600, mx: 'auto' }}>
            <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ pb: 2 }}>
                <Box>
                    <Typography variant="h6" fontWeight={700}>Manage stock</Typography>
                    <Typography variant="body2" color="text.secondary">{product?.name}</Typography>
                </Box>
                <IconButton onClick={close} aria-label="Close"><CloseIcon /></IconButton>
            </Stack>

            <Paper variant="outlined" sx={{ p: 2, mb: 3, borderRadius: 2, display: 'flex', justifyContent: 'space-between' }}>
                <Box>
                    <Typography variant="body2" color="text.secondary">Current stock</Typography>
                    <Typography variant="h4" fontWeight={700}>{stock}</Typography>
                </Box>
                {units > 0 && (
                    <Box textAlign="right">
                        <Typography variant="body2" color="text.secondary">After update</Typography>
                        <Typography variant="h4" fontWeight={700} color={stock + change < 0 ? 'error.main' : 'primary.main'}>
                            {stock + change}
                        </Typography>
                    </Box>
                )}
            </Paper>

            <Stack component="form" onSubmit={handleAdjust} spacing={2}>
                <ToggleButtonGroup fullWidth exclusive size="small" value={mode}
                    color={mode === 'add' ? 'success' : 'error'}
                    onChange={(_, v) => { if (v) { setMode(v); setReason(''); } }}>
                    <ToggleButton value="add">Add stock</ToggleButton>
                    <ToggleButton value="remove">Remove stock</ToggleButton>
                </ToggleButtonGroup>
                <TextField label="Quantity" type="number" size="small" fullWidth value={quantity}
                    onChange={(e) => setQuantity(e.target.value)} inputProps={{ min: 1, step: 1 }} />
                <TextField label="Reason" size="small" fullWidth value={reason} onChange={(e) => setReason(e.target.value)} />
                <Stack direction="row" flexWrap="wrap" sx={{ gap: 1 }}>
                    {REASONS[mode].map((r) => (
                        <Chip key={r} label={r} size="small" onClick={() => setReason(r)}
                            color={reason === r ? 'primary' : 'default'} />
                    ))}
                </Stack>
                {message && <Alert severity={message.severity}>{message.text}</Alert>}
                <Button type="submit" variant="contained" disableElevation disabled={isAdjusting}>
                    {isAdjusting ? <CircularProgress size={22} color="inherit" /> : 'Update stock'}
                </Button>
            </Stack>

            <Divider sx={{ my: 3 }} />
            <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>Stock history</Typography>

            {isLogsLoading ? (
                <CircularProgress size={24} />
            ) : isError ? (
                <Alert severity="error" action={<Button color="inherit" size="small" onClick={refetch}>Retry</Button>}>
                    Could not load history
                </Alert>
            ) : logs.length === 0 ? (
                <Typography variant="body2" color="text.secondary">No stock changes yet.</Typography>
            ) : (
                <Box sx={{ maxHeight: 360, overflowY: 'auto' }}>
                    {logs.map((log) => (
                        <Stack key={log.logID} direction="row" justifyContent="space-between" spacing={2}
                            sx={{ py: 1.5, borderBottom: 1, borderColor: 'divider' }}>
                            <Box sx={{ minWidth: 0 }}>
                                <Typography variant="body2" fontWeight={600}>{log.reason}</Typography>
                                <Typography variant="caption" color="text.secondary">
                                    {log.name}, {log.timestamp ? new Date(log.timestamp).toLocaleString() : ''}
                                </Typography>
                            </Box>
                            <Typography fontWeight={700} color={log.quantityChanged > 0 ? 'success.main' : 'error.main'}>
                                {log.quantityChanged > 0 ? '+' : ''}{log.quantityChanged}
                            </Typography>
                        </Stack>
                    ))}
                </Box>
            )}
        </Box>
    );
};

ProductInventoryManager.propTypes = {
    product: PropTypes.object.isRequired,
};

export default ProductInventoryManager;
