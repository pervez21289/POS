import React from 'react';
import {
    Box, Typography, Divider, IconButton,
    Stack, Button, Paper, useTheme
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import PrintIcon from '@mui/icons-material/Print';
import CloseIcon from '@mui/icons-material/Close';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';

const CartPanel = ({
    cartItems,
    totalAmount,
    totalItems,
    onCheckout,
    onUpdateQuantity,
    onRemoveItem,
    onPrintOrder,
    subtotal = 0,
    cgst = 0,
    sgst = 0,
    netAmount = 0,
    halfGstRate = 0,
    isMobile = false,
    onClose,
}) => {
    const theme = useTheme();
    const computedSubtotal = subtotal || cartItems.reduce((sum, item) => sum + (item.quantity * item.price), 0);
    const computedNet = netAmount || totalAmount;

    // Common text styles for dark, bold text
    const darkText = { color: theme.palette.text.primary, fontWeight: 500 };
    const labelText = { color: theme.palette.text.primary, fontWeight: 400 };

    if (isMobile) {
        return (
            <Box
                sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    height: '100vh',
                    bgcolor: 'white',
                }}
            >
                {/* Header */}
                <Box
                    sx={{
                        p: 2,
                        pb: 1,
                        borderBottom: '1px solid #eaeaea',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexShrink: 0,
                    }}
                >
                    <Typography variant="h6" fontWeight={700} sx={darkText}>
                        Cart ({totalItems})
                    </Typography>
                    <IconButton onClick={onClose} size="small">
                        <CloseIcon />
                    </IconButton>
                </Box>

                {/* Item List */}
                <Box sx={{ flex: 1, overflow: 'auto', px: 2, py: 1 }}>
                    {cartItems.length === 0 ? (
                        <Box
                            sx={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                height: '100%',
                                color: theme.palette.text.primary,
                            }}
                        >
                            <ShoppingCartIcon sx={{ fontSize: 48, opacity: 0.3, mb: 1 }} />
                            <Typography sx={darkText}>Cart is empty</Typography>
                        </Box>
                    ) : (
                        <Stack spacing={1.5}>
                            {cartItems.map((item) => (
                                <Paper
                                    key={item.productID}
                                    elevation={0}
                                    sx={{
                                        p: 1.5,
                                        borderRadius: 2,
                                        border: '1px solid #eaeaea',
                                    }}
                                >
                                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                                        <Box sx={{ flex: 1, minWidth: 0 }}>
                                            <Typography fontWeight={600} noWrap fontSize="0.9rem" sx={darkText}>
                                                {item.name}
                                            </Typography>
                                            <Typography variant="caption" sx={{ ...labelText, fontSize: '0.75rem' }}>
                                                ₹{item.price.toFixed(2)}
                                            </Typography>
                                        </Box>
                                        <IconButton
                                            size="small"
                                            onClick={() => onRemoveItem(item.productID)}
                                            sx={{ color: 'grey.600' }}
                                        >
                                            <DeleteOutlineIcon fontSize="small" />
                                        </IconButton>
                                    </Stack>

                                    <Stack
                                        direction="row"
                                        justifyContent="space-between"
                                        alignItems="center"
                                        sx={{ mt: 1 }}
                                    >
                                        <Stack direction="row" alignItems="center" spacing={0.5}>
                                            <IconButton
                                                size="small"
                                                onClick={() => onUpdateQuantity(item.productID, item.quantity - 1)}
                                                disabled={item.quantity <= 1}
                                                sx={{
                                                    border: '1px solid #d0d0d0',
                                                    borderRadius: 1,
                                                    width: 28,
                                                    height: 28,
                                                }}
                                            >
                                                <RemoveIcon fontSize="small" />
                                            </IconButton>
                                            <Typography sx={{ minWidth: 28, textAlign: 'center', fontSize: '0.9rem', ...darkText }}>
                                                {item.quantity}
                                            </Typography>
                                            <IconButton
                                                size="small"
                                                onClick={() => onUpdateQuantity(item.productID, item.quantity + 1)}
                                                sx={{
                                                    border: '1px solid #d0d0d0',
                                                    borderRadius: 1,
                                                    width: 28,
                                                    height: 28,
                                                }}
                                            >
                                                <AddIcon fontSize="small" />
                                            </IconButton>
                                        </Stack>
                                        <Typography fontWeight={700} color="primary.main" sx={{ ...darkText, color: 'primary.main' }}>
                                            ₹{(item.quantity * item.price).toFixed(2)}
                                        </Typography>
                                    </Stack>
                                </Paper>
                            ))}
                        </Stack>
                    )}
                </Box>

                {/* Summary & Checkout – fixed at bottom */}
                <Box
                    sx={{
                        borderTop: '1px solid #eaeaea',
                        bgcolor: 'white',
                        px: 2,
                        py: 1.5,
                        pb: 'env(safe-area-inset-bottom, 16px)',
                        flexShrink: 0,
                    }}
                >
                    <Stack spacing={0.5}>
                        <Stack direction="row" justifyContent="space-between">
                            <Typography variant="body2" sx={labelText}>Subtotal</Typography>
                            <Typography variant="body2" sx={darkText}>₹{computedSubtotal.toFixed(2)}</Typography>
                        </Stack>
                        <Stack direction="row" justifyContent="space-between">
                            <Typography variant="body2" sx={labelText}>
                                CGST {halfGstRate > 0 ? `(${halfGstRate.toFixed(2)}%)` : ''}
                            </Typography>
                            <Typography variant="body2" sx={darkText}>₹{cgst.toFixed(2)}</Typography>
                        </Stack>
                        <Stack direction="row" justifyContent="space-between">
                            <Typography variant="body2" sx={labelText}>
                                SGST {halfGstRate > 0 ? `(${halfGstRate.toFixed(2)}%)` : ''}
                            </Typography>
                            <Typography variant="body2" sx={darkText}>₹{sgst.toFixed(2)}</Typography>
                        </Stack>
                        <Divider sx={{ my: 0.5 }} />
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                            <Typography variant="subtitle1" fontWeight={700} sx={darkText}>Total</Typography>
                            <Typography variant="h6" fontWeight={800} color="primary.main">
                                ₹{computedNet.toFixed(2)}
                            </Typography>
                        </Stack>
                    </Stack>

                    <Button
                        variant="contained"
                        fullWidth
                        size="large"
                        disabled={cartItems.length === 0}
                        onClick={onCheckout}
                        sx={{
                            mt: 1.5,
                            borderRadius: 2,
                            py: 1.5,
                            textTransform: 'none',
                            fontWeight: 700,
                            fontSize: '1rem',
                            background: 'linear-gradient(to right, #0055FF, #00D4FF)',
                            '&:hover': {
                                background: 'linear-gradient(to right, #0044CC, #00B8E6)',
                            },
                        }}
                    >
                        Proceed to Payment
                    </Button>
                </Box>
            </Box>
        );
    }

    // --- Desktop version ---
    const hasItems = cartItems.length > 0;
    const border = '#E6EAF0';

    const stepperBtn = {
        width: 22,
        height: 22,
        color: 'text.primary',
        '&:hover': { bgcolor: '#E9EEF6' },
        '&.Mui-disabled': { opacity: 0.35 },
    };

    const SummaryRow = ({ label, value }) => (
        <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="body2" sx={{ ...labelText, color: 'text.secondary' }}>{label}</Typography>
            <Typography variant="body2" sx={darkText}>₹{value.toFixed(2)}</Typography>
        </Stack>
    );

    return (
        <Paper
            elevation={0}
            sx={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                borderRadius: 3,
                bgcolor: '#fff',
                overflow: 'hidden',
                border: `1px solid ${border}`,
                boxShadow: '0 8px 28px rgba(16, 24, 40, 0.07)',
            }}
        >
            {/* Header */}
            <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                sx={{
                    px: 2.5,
                    py: 2,
                    borderBottom: `1px solid ${border}`,
                    background: 'linear-gradient(135deg, #F2F8FF 0%, #F3FBF4 100%)',
                    flexShrink: 0,
                }}
            >
                <Stack direction="row" alignItems="center" spacing={1.25}>
                    <Box
                        sx={{
                            width: 36,
                            height: 36,
                            borderRadius: 2,
                            display: 'grid',
                            placeItems: 'center',
                            color: '#fff',
                            background: 'linear-gradient(135deg, #0055FF, #00D4FF)',
                        }}
                    >
                        <ShoppingCartIcon fontSize="small" />
                    </Box>
                    <Typography variant="h6" fontWeight={700} sx={{ ...darkText, lineHeight: 1.2 }}>
                        Current Order
                    </Typography>
                </Stack>
                <Box
                    sx={{
                        px: 1.25,
                        py: 0.25,
                        borderRadius: 99,
                        bgcolor: '#fff',
                        border: `1px solid ${border}`,
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        color: 'text.primary',
                    }}
                >
                    {totalItems} {totalItems === 1 ? 'item' : 'items'}
                </Box>
            </Stack>

            {/* Item list */}
            <Box
                sx={{
                    flex: 1,
                    minHeight: 0,
                    overflow: 'auto',
                    px: 1.5,
                    py: 0.5,
                    '&::-webkit-scrollbar': { width: 6 },
                    '&::-webkit-scrollbar-thumb': { bgcolor: '#D5DCE6', borderRadius: 3 },
                }}
            >
                {!hasItems ? (
                    <Stack alignItems="center" justifyContent="center" spacing={1} sx={{ height: '100%', py: 6, color: 'text.secondary' }}>
                        <Box
                            sx={{
                                width: 72,
                                height: 72,
                                borderRadius: '50%',
                                display: 'grid',
                                placeItems: 'center',
                                bgcolor: '#F1F6FD',
                            }}
                        >
                            <ShoppingCartIcon sx={{ fontSize: 34, color: '#9DB7DE' }} />
                        </Box>
                        <Typography sx={darkText}>Cart is empty</Typography>
                        <Typography variant="body2" color="text.secondary">
                            Select a product to add it here
                        </Typography>
                    </Stack>
                ) : (
                    cartItems.map((item, index) => (
                        <Box
                            key={item.productID}
                            sx={{
                                display: 'grid',
                                gridTemplateColumns: 'minmax(0, 1fr) auto 72px auto',
                                alignItems: 'center',
                                columnGap: 1,
                                px: 1,
                                py: 0.6,
                                borderRadius: 2,
                                borderBottom: index < cartItems.length - 1 ? `1px solid #F0F3F8` : 'none',
                                transition: 'background-color .15s',
                                '&:hover': { bgcolor: '#F7FAFE' },
                            }}
                        >
                            {/* Name + unit price */}
                            <Box sx={{ minWidth: 0 }}>
                                <Typography noWrap fontWeight={600} fontSize="0.8rem" lineHeight={1.3} sx={darkText} title={item.name}>
                                    {item.name}
                                </Typography>
                                <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.68rem', lineHeight: 1.2, display: 'block' }}>
                                    ₹{item.price.toFixed(2)} each
                                </Typography>
                            </Box>

                            {/* Quantity stepper */}
                            <Stack
                                direction="row"
                                alignItems="center"
                                sx={{
                                    border: '1px solid #DCE3EE',
                                    borderRadius: 99,
                                    bgcolor: '#F7F9FC',
                                    p: 0.25,
                                }}
                            >
                                <IconButton
                                    size="small"
                                    aria-label="Decrease quantity"
                                    onClick={() => onUpdateQuantity(item.productID, item.quantity - 1)}
                                    disabled={item.quantity <= 1}
                                    sx={stepperBtn}
                                >
                                    <RemoveIcon sx={{ fontSize: 14 }} />
                                </IconButton>
                                <Typography sx={{ minWidth: 24, textAlign: 'center', fontSize: '0.8rem', ...darkText, fontWeight: 600 }}>
                                    {item.quantity}
                                </Typography>
                                <IconButton
                                    size="small"
                                    aria-label="Increase quantity"
                                    onClick={() => onUpdateQuantity(item.productID, item.quantity + 1)}
                                    sx={stepperBtn}
                                >
                                    <AddIcon sx={{ fontSize: 14 }} />
                                </IconButton>
                            </Stack>

                            {/* Line total */}
                            <Typography align="right" fontWeight={700} fontSize="0.85rem" sx={darkText}>
                                ₹{(item.quantity * item.price).toFixed(2)}
                            </Typography>

                            {/* Remove */}
                            <IconButton
                                size="small"
                                aria-label={`Remove ${item.name}`}
                                onClick={() => onRemoveItem(item.productID)}
                                sx={{
                                    color: 'grey.500',
                                    '&:hover': { color: '#d32f2f', bgcolor: '#FDECEC' },
                                }}
                            >
                                <DeleteOutlineIcon sx={{ fontSize: 18 }} />
                            </IconButton>
                        </Box>
                    ))
                )}
            </Box>

            {/* Summary & actions */}
            <Box
                sx={{
                    px: 2.5,
                    pt: 2,
                    pb: 2.5,
                    borderTop: `1px solid ${border}`,
                    bgcolor: '#F8FAFD',
                    flexShrink: 0,
                }}
            >
                <Stack spacing={0.75}>
                    <SummaryRow label="Subtotal" value={computedSubtotal} />
                    <SummaryRow label={`CGST${halfGstRate > 0 ? ` (${halfGstRate.toFixed(2)}%)` : ''}`} value={cgst} />
                    <SummaryRow label={`SGST${halfGstRate > 0 ? ` (${halfGstRate.toFixed(2)}%)` : ''}`} value={sgst} />
                </Stack>

                <Divider sx={{ my: 1.5, borderStyle: 'dashed' }} />

                <Stack direction="row" justifyContent="space-between" alignItems="baseline">
                    <Typography variant="subtitle1" fontWeight={700} sx={darkText}>Total</Typography>
                    <Typography variant="h5" fontWeight={800} color="primary.main">
                        ₹{computedNet.toFixed(2)}
                    </Typography>
                </Stack>

                <Stack direction="row" spacing={1.25} sx={{ mt: 2 }}>
                    <Button
                        variant="outlined"
                        startIcon={<PrintIcon />}
                        disabled={!hasItems}
                        onClick={onPrintOrder}
                        sx={{
                            flex: 1,
                            borderRadius: 2,
                            py: 1.25,
                            textTransform: 'none',
                            fontWeight: 600,
                            bgcolor: '#fff',
                        }}
                    >
                        Print
                    </Button>
                    <Button
                        variant="contained"
                        disabled={!hasItems}
                        onClick={onCheckout}
                        sx={{
                            flex: 2,
                            borderRadius: 2,
                            py: 1.25,
                            textTransform: 'none',
                            fontWeight: 700,
                            fontSize: '1rem',
                            boxShadow: '0 6px 16px rgba(0, 85, 255, 0.25)',
                            background: 'linear-gradient(to right, #0055FF, #00D4FF)',
                            '&:hover': {
                                background: 'linear-gradient(to right, #0044CC, #00B8E6)',
                                boxShadow: '0 8px 20px rgba(0, 85, 255, 0.32)',
                            },
                            '&.Mui-disabled': { background: '#E3E8F0', boxShadow: 'none' },
                        }}
                    >
                        Checkout
                    </Button>
                </Stack>
            </Box>
        </Paper>
    );
};

export default CartPanel;
