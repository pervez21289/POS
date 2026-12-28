import React from 'react';
import { Box, Typography, Stack, ButtonBase } from '@mui/material';

export const money = (v) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(Number(v) || 0);

export const formatTime = (v) => {
    const d = new Date(v);
    return !v || Number.isNaN(d.getTime())
        ? v || ''
        : d.toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: 'numeric', minute: '2-digit' });
};

export const isPaidStatus = (s) => s?.toLowerCase() === 'paid';

export const StatusTag = ({ status }) => {
    const paid = isPaidStatus(status);
    const tone = paid ? 'success' : 'warning';
    return (
        <Box component="span" sx={{
            display: 'inline-flex', alignItems: 'center', gap: 0.75, px: 1, py: 0.25,
            borderRadius: 1, border: 1, borderColor: `${tone}.main`, color: 'text.primary',
            fontSize: '0.75rem', fontWeight: 600, lineHeight: 1.6,
        }}>
            <Box component="span" sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: `${tone}.main` }} />
            {paid ? 'Paid' : 'Unpaid'}
        </Box>
    );
};

// Each card looks like a bill stub: coloured edge for status, dashed tear line above the total
const renderMobileCards = (handleViewInvoice, rows) => (
    <Stack spacing={1.25}>
        {rows.map((row) => (
            <ButtonBase
                key={row.saleID}
                focusRipple
                onClick={() => handleViewInvoice(row)}
                sx={{
                    display: 'block', width: '100%', textAlign: 'left', p: 1.5,
                    bgcolor: 'background.paper', borderRadius: 2, border: 1, borderColor: 'divider',
                    borderLeft: 5,
                    borderLeftColor: isPaidStatus(row.p_Status) ? 'success.main' : 'warning.main',
                }}
            >
                <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                    <Box sx={{ minWidth: 0 }}>
                        <Typography noWrap fontWeight={700} fontSize="0.95rem">
                            {row.customerName || 'Walk-in customer'}
                        </Typography>
                        <Typography noWrap variant="caption" color="text.secondary" display="block">
                            {row.billNo}, {formatTime(row.saleTime)}
                        </Typography>
                    </Box>
                    <StatusTag status={row.p_Status} />
                </Stack>

                <Stack direction="row" justifyContent="space-between" alignItems="flex-end"
                    sx={{ mt: 1, pt: 1, borderTop: '1px dashed', borderColor: 'divider' }}>
                    <Typography variant="caption" color="text.secondary">
                        Total {money(row.totalAmount)}, tax {money(row.taxAmount)}
                        {Number(row.discountAmount) > 0 && `, discount ${money(row.discountAmount)}`}
                    </Typography>
                    <Typography fontWeight={800} fontSize="1.1rem" sx={{ fontVariantNumeric: 'tabular-nums', ml: 1 }}>
                        {money(row.netAmount)}
                    </Typography>
                </Stack>
            </ButtonBase>
        ))}
    </Stack>
);

export default renderMobileCards;
