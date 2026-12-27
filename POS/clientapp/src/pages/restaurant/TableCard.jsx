import React, { useState } from 'react';
import {
    Box,
    Chip,
    CircularProgress,
    IconButton,
    Paper,
    Stack,
    Tooltip,
    Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';

const formatINR = (value) =>
    `₹${value.toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;

/**
 * Visual states
 *  - Vacant   : dashed outline, muted, no side rail
 *  - Running  : solid outline, amber side rail + amber table tile
 *  - Selected : primary ring, primary side rail + primary table tile
 *
 * Props are unchanged: tableNo, items, isSelected, onSelect, onDelete, onPrintKOT
 */
const TableCard = ({ tableNo, items, isSelected, onSelect, onDelete, onPrintKOT }) => {
    const [printing, setPrinting] = useState(false);

    const itemCount = items?.length || 0;
    const totalAmount = items?.reduce((sum, item) => sum + item.price * item.quantity, 0) || 0;
    const hasItems = itemCount > 0;

    const handlePrintKOT = async (e) => {
        debugger;
        e.stopPropagation();
        if (printing || !hasItems) return;
        setPrinting(true);
        try {
            await onPrintKOT(tableNo, items);
        } finally {
            setPrinting(false);
        }
    };

    const handleDelete = (e) => {
        e.stopPropagation();
        onDelete();
    };

    const handleKeyDown = (e) => {
        if (e.target !== e.currentTarget) return; // ignore keys from inner buttons
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect?.();
        }
    };

    const tableLabel = String(tableNo);

    return (
        <Paper
            elevation={0}
            role="button"
            tabIndex={0}
            aria-pressed={!!isSelected}
            aria-label={`Table ${tableNo}, ${hasItems ? `${itemCount} items, ${formatINR(totalAmount)}` : 'no items'}`}
            onClick={onSelect}
            onKeyDown={handleKeyDown}
            sx={(theme) => {
                const { primary, warning, divider } = {
                    primary: theme.palette.primary.main,
                    warning: theme.palette.warning.main,
                    divider: theme.palette.divider,
                };

                return {
                    position: 'relative',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 1.5,
                    minHeight: 132,
                    p: 2,
                    pl: 2.5,
                    borderRadius: 3,
                    cursor: 'pointer',
                    bgcolor: isSelected ? alpha(primary, 0.05) : 'background.paper',
                    border: '1.5px',
                    borderStyle: hasItems || isSelected ? 'solid' : 'dashed',
                    borderColor: isSelected ? primary : hasItems ? divider : theme.palette.grey[400],
                    boxShadow: isSelected
                        ? `0 0 0 3px ${alpha(primary, 0.16)}, ${theme.shadows[3]}`
                        : 'none',
                    transition: theme.transitions.create(['box-shadow', 'border-color', 'background-color'], {
                        duration: 180,
                    }),

                    // Side rail encodes table status
                    '&::before': {
                        content: '""',
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        bottom: 0,
                        width: 5,
                        bgcolor: isSelected ? primary : hasItems ? warning : 'transparent',
                    },

                    '&:hover': {
                        borderColor: isSelected ? primary : alpha(primary, 0.5),
                        boxShadow: isSelected
                            ? `0 0 0 3px ${alpha(primary, 0.2)}, ${theme.shadows[4]}`
                            : theme.shadows[3],
                    },
                    '&:focus-visible': {
                        outline: `3px solid ${alpha(primary, 0.45)}`,
                        outlineOffset: 2,
                    },
                    '@media (prefers-reduced-motion: reduce)': {
                        transition: 'none',
                    },
                };
            }}
        >
            {/* Header: table tile, name + status line, actions */}
            <Stack direction="row" alignItems="center" spacing={1.5}>
                <Box
                    sx={(theme) => ({
                        flexShrink: 0,
                        width: 48,
                        height: 48,
                        borderRadius: 2,
                        display: 'grid',
                        placeItems: 'center',
                        fontWeight: 800,
                        fontSize: tableLabel.length > 3 ? '0.95rem' : tableLabel.length > 2 ? '1.1rem' : '1.35rem',
                        fontVariantNumeric: 'tabular-nums',
                        letterSpacing: '-0.02em',
                        bgcolor: isSelected
                            ? 'primary.main'
                            : hasItems
                                ? alpha(theme.palette.warning.main, 0.18)
                                : 'action.hover',
                        color: isSelected
                            ? 'primary.contrastText'
                            : hasItems
                                ? 'warning.dark'
                                : 'text.secondary',
                    })}
                >
                    {tableLabel}
                </Box>

               

                <Stack direction="row" spacing={0.25} sx={{ flexShrink: 0 }}>
                    <Tooltip title={hasItems ? 'Print KOT' : 'Add items to print KOT'}>
                        {/* span keeps the tooltip working while the button is disabled */}
                        <span>
                            <IconButton
                                size="small"
                                color="primary"
                                onClick={handlePrintKOT}
                                disabled={!hasItems || printing}
                                aria-label={`Print KOT for table ${tableNo}`}
                            >
                                {printing ? (
                                    <CircularProgress size={18} thickness={5} />
                                ) : (
                                    <PrintOutlinedIcon fontSize="small" />
                                )}
                            </IconButton>
                        </span>
                    </Tooltip>
                    <Tooltip title="Delete table">
                        <IconButton
                            size="small"
                            onClick={handleDelete}
                            aria-label={`Delete table ${tableNo}`}
                            sx={{
                                color: 'text.secondary',
                                '&:hover': {
                                    color: 'error.main',
                                    bgcolor: (theme) => alpha(theme.palette.error.main, 0.08),
                                },
                            }}
                        >
                            <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                    </Tooltip>
                </Stack>
            </Stack>

            {/* Footer: receipt-style tear line, then the total */}
            <Box
                sx={{
                    mt: 'auto',
                    pt: 1.25,
                    borderTop: '1.5px dashed',
                    borderColor: 'divider',
                    display: 'flex',
                    alignItems: 'flex-end',
                    justifyContent: 'space-between',
                    gap: 1,
                }}
            >
                <Box sx={{ minWidth: 0 }}>
                    <Typography variant="caption" color="text.secondary" lineHeight={1}>
                        Total
                    </Typography>
                    <Typography
                        variant="h6"
                        fontWeight={700}
                        noWrap
                        sx={{
                            lineHeight: 1.25,
                            fontVariantNumeric: 'tabular-nums',
                            color: hasItems ? (isSelected ? 'primary.main' : 'text.primary') : 'text.disabled',
                        }}
                    >
                        {formatINR(totalAmount)}
                    </Typography>
                </Box>

                {isSelected && (
                    <Chip
                        label="Active"
                        size="small"
                        color="primary"
                        sx={{ height: 22, fontSize: '0.72rem', fontWeight: 600 }}
                    />
                )}
            </Box>
        </Paper>
    );
};

export default TableCard;
