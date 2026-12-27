import React, { useState, useRef, useEffect } from 'react';
import {
    Box, Button, TextField, Typography, CircularProgress,
    Stack, IconButton, InputAdornment, Chip
} from '@mui/material';
import PhoneIcon from '@mui/icons-material/Phone';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import CloseIcon from '@mui/icons-material/Close';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { useDispatch, useSelector } from 'react-redux';
import { setReceiptInfo } from "./../../store/reducers/sales";
import { showAlert } from "./../../store/reducers/alert";
import SaleService from './../../services/SaleService';
import { db } from '../../data/db';
import { formatDateTime } from '../../utils/common';
import PaymentMode from './PaymentMode';
import { printReceipt } from './receiptPrinter';

const PAYMENT_STATUS_PAID = 1;

// Shared look & feel
const BORDER = '#E6EAF0';
const BRAND_GRADIENT = 'linear-gradient(to right, #0055FF, #00D4FF)';
const BRAND_GRADIENT_HOVER = 'linear-gradient(to right, #0044CC, #00B8E6)';

const fieldSx = {
    '& .MuiOutlinedInput-root': {
        borderRadius: 2,
        backgroundColor: '#F8FAFD',
        transition: 'background-color .2s, box-shadow .2s',
        '& fieldset': { borderColor: '#DCE3EE' },
        '&:hover': { backgroundColor: '#F2F6FC' },
        '&:hover fieldset': { borderColor: '#B9C6DA' },
        '&.Mui-focused': {
            backgroundColor: '#fff',
            boxShadow: '0 0 0 3px rgba(0, 85, 255, 0.14)',
        },
        '&.Mui-focused fieldset': { borderColor: '#0055FF', borderWidth: 1 },
        '&.Mui-disabled': { backgroundColor: '#F1F4F9' },
    },
    '& .MuiFormHelperText-root': { marginLeft: 0.5, marginTop: 0.5, fontSize: '0.7rem' },
};

const FieldLabel = ({ children, required }) => (
    <Typography fontWeight={600} sx={{ mb: 0.5, color: 'text.primary', fontSize: '0.78rem' }}>
        {children}
        {required && <span style={{ color: '#d32f2f' }}> *</span>}
    </Typography>
);

const ReceiptPrintWrapper = ({ onClose, onSuccess, tableNo }) => {
    const { receiptInfo, basicSettings } = useSelector(state => state.sales);
    const { userDetails } = useSelector((state) => state.users);
    const dispatch = useDispatch();

    const [PaymentModeID, setPaymentModeID] = useState(null);
    const [mobileError, setMobileError] = useState('');
    const [mobileNumber, setMobileNumber] = useState('');
    const [customerName, setCustomerName] = useState('');
    const [customerId, setCustomerId] = useState(null);
    const [paymentModeError, setPaymentModeError] = useState('');
    const [loading, setLoading] = useState(false);

    // Ref for mobile number input to auto-focus
    const mobileInputRef = useRef(null);

    // Auto-focus mobile number input when component mounts
    useEffect(() => {
        if (mobileInputRef.current) {
            setTimeout(() => {
                mobileInputRef.current.focus();
            }, 100);
        }
    }, []);

    // Handle mobile search
    const handleMobileSearch = async (value) => {
        try {
            const customer = await SaleService.GetCustomerByNumber(value);
            setCustomerName(customer.customerName);
            setCustomerId(customer.id);
        } catch (error) {
            console.error(error);
        }
    };

    const printReceipts = (sale) => {
        printReceipt({
            type: 'sale',
            sale: sale,
            items: sale.saleItems.map(item => ({
                name: item.name,
                barcode: item.barcode || '-',
                quantity: item.quantity,
                price: item.salePrice || item.price || 0,
            })),
            storeInfo: basicSettings,
            title: 'Receipt',
        });
    };

    // Handle checkout (payment)
    const handleCheckout = async () => {
        if (!PaymentModeID) {
            setPaymentModeError('Please select a payment mode');
            return;
        }

        const mobileRegex = /^[6-9]\d{9}$/;
        if (!mobileRegex.test(mobileNumber) || mobileNumber === '') {
            setMobileError('Invalid mobile number');
            return;
        }

        setLoading(true);
        try {
          
            const sale = {
                billNo: await generateInvoiceNumber(),
                userID: userDetails?.id || 0,
                customerID: customerId || null,
                totalAmount: receiptInfo?.totalAmount || 0,
                discountAmount: receiptInfo?.discountAmount || 0,
                taxAmount: receiptInfo?.taxAmount || 0,
                paymentStatus: PAYMENT_STATUS_PAID,
                notes: receiptInfo?.notes || '',
                mobileNumber: mobileNumber,
                customerName: customerName,
                PaymentModeID: PaymentModeID,
                saleItems: receiptInfo?.saleItems || [],
                saleTime: formatDateTime(new Date()),
                userName: userDetails?.name || '',
                tableNo: tableNo || 'N/A',
                cgst: receiptInfo?.cgst || 0,
                sgst: receiptInfo?.sgst || 0,
                netAmount: receiptInfo?.netAmount || 0,
                halfGstRate: receiptInfo?.halfGstRate || 0
            };

            await addBill(sale);
            dispatch(setReceiptInfo({ receiptInfo: sale }));
            dispatch(showAlert({ open: true, message: 'Payment successfully completed!', severity: 'success' }));

            // Clear cart and close modal
            setTimeout(() => {
                printReceipts(sale);
                dispatch(setReceiptInfo({ receiptInfo: { saleItems: [] } }));
                if (onSuccess) onSuccess();
                if (onClose) onClose();
            }, 100);
        } catch (error) {
            console.error('Payment error:', error);
            dispatch(showAlert({ open: true, message: 'Payment failed. Please try again.', severity: 'error' }));
        } finally {
            setLoading(false);
        }
    };

    const addBill = async (sale) => {
        await db.bills.add({
            createdAt: new Date(),
            sales: sale,
            isSynced: false
        });
    };

    const generateInvoiceNumber = async () => {
        const now = new Date();
        const year = String(now.getFullYear()).slice(2);
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        const datePart = `${year}${month}${day}`;

        const lastLocalBill = await db.bills.orderBy('id').reverse().first();
        const lastLocalId = lastLocalBill?.id ?? 1;

        return `INV${datePart}${lastLocalId}`;
    };

    const itemCount = receiptInfo?.saleItems?.length || 0;

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', bgcolor: '#fff', borderRadius: 3, overflow: 'hidden' }}>
            {/* Header */}
            <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                sx={{
                    px: 3,
                    py: 2,
                    borderBottom: `1px solid ${BORDER}`,
                    background: 'linear-gradient(135deg, #F2F8FF 0%, #F3FBF4 100%)',
                }}
            >
                <Stack direction="row" alignItems="center" spacing={1.5}>
                    <Box
                        sx={{
                            width: 34,
                            height: 34,
                            borderRadius: 2,
                            display: 'grid',
                            placeItems: 'center',
                            color: '#fff',
                            background: BRAND_GRADIENT,
                        }}
                    >
                        <ReceiptLongIcon fontSize="small" />
                    </Box>
                    <Box>
                        <Typography fontWeight={700} sx={{ lineHeight: 1.2, fontSize: '1.05rem' }}>
                            Payment Details
                        </Typography>
                        <Typography color="text.secondary" sx={{ fontSize: '0.72rem' }}>
                            Enter customer details to complete the bill
                        </Typography>
                    </Box>
                </Stack>
                {onClose && (
                    <IconButton onClick={onClose} disabled={loading} size="small" aria-label="Close">
                        <CloseIcon />
                    </IconButton>
                )}
            </Stack>

            {/* Body */}
            <Stack spacing={2} sx={{ px: 3, py: 2 }}>
                {/* Amount to pay */}
                <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    sx={{
                        px: 2.25,
                        py: 1.25,
                        borderRadius: 2.5,
                        border: '1px solid #D6E6FB',
                        background: 'linear-gradient(135deg, #EEF5FF 0%, #EFFAF1 100%)',
                    }}
                >
                    <Box>
                        <Typography color="text.secondary" sx={{ fontSize: '0.78rem' }}>
                            Amount to pay
                        </Typography>
                        <Typography fontWeight={800} color="primary.main" sx={{ lineHeight: 1.2, fontSize: '1.6rem' }}>
                            ₹{receiptInfo?.netAmount?.toFixed(2) || '0.00'}
                        </Typography>
                    </Box>
                    {itemCount > 0 && (
                        <Chip
                            label={`${itemCount} ${itemCount === 1 ? 'item' : 'items'}`}
                            size="small"
                            sx={{ bgcolor: '#fff', border: `1px solid ${BORDER}`, fontWeight: 600, fontSize: '0.72rem', height: 22 }}
                        />
                    )}
                </Stack>

                {/* Mobile number */}
                <Box>
                    <FieldLabel required>Mobile number</FieldLabel>
                    <TextField
                        fullWidth
                        type="tel"
                        placeholder="10-digit mobile number"
                        inputMode="numeric"
                        value={mobileNumber}
                        inputRef={mobileInputRef}
                        onChange={(e) => {
                            const value = e.target.value;
                            if (!/^\d*$/.test(value)) return;

                            setMobileNumber(value);

                            if (value.length === 10) {
                                if (!/^[6-9]\d{9}$/.test(value)) {
                                    setMobileError('Invalid mobile number');
                                   
                                } else {
                                    setMobileError('');
                                    handleMobileSearch(value);
                                }
                            } else {
                                setMobileError('');
                            }
                        }}
                        error={!!mobileError}
                        helperText={mobileError || ' '}
                        InputProps={{
                            startAdornment: (
                                <InputAdornment position="start">
                                    <PhoneIcon sx={{ color: 'text.secondary', mr: 0.5 }} fontSize="small" />
                                    <Typography fontWeight={600} color="text.secondary" sx={{ fontSize: '0.85rem' }}>+91</Typography>
                                </InputAdornment>
                            ),
                        }}
                        inputProps={{
                            maxLength: 10,
                            style: {
                                fontSize: '1.05rem',
                                fontWeight: 600,
                                letterSpacing: '1.2px',
                                fontVariantNumeric: 'tabular-nums',
                                padding: '11px 8px',
                            },
                        }}
                        autoFocus
                        sx={{ ...fieldSx, '& .MuiFormHelperText-root': { ...fieldSx['& .MuiFormHelperText-root'], minHeight: 20, mb: -1 } }}
                    />
                </Box>

                {/* Customer name */}
                <Box>
                    <Stack direction="row" alignItems="center" justifyContent="space-between">
                        <FieldLabel>Customer name</FieldLabel>
                        {customerId && (
                            <Chip
                                icon={<CheckCircleIcon />}
                                label="Existing customer"
                                size="small"
                                color="success"
                                variant="outlined"
                                sx={{ mb: 0.75, height: 20, fontSize: '0.68rem', fontWeight: 600 }}
                            />
                        )}
                    </Stack>
                    <TextField
                        fullWidth
                        placeholder="Optional"
                        value={customerName}
                        onChange={(e) => {
                            setCustomerName(e.target.value)
                        }}
                        disabled={!!customerId}
                        InputProps={{
                            startAdornment: (
                                <InputAdornment position="start">
                                    <PersonOutlineIcon sx={{ color: 'text.secondary' }} fontSize="small" />
                                </InputAdornment>
                            ),
                        }}
                        inputProps={{ style: { fontSize: '0.9rem', padding: '11px 8px' } }}
                        sx={fieldSx}
                    />
                </Box>

                {/* Payment mode */}
                <Box>
                    <PaymentMode
                        PaymentModeID={PaymentModeID}
                        setPaymentModeID={(id) => {
                            setPaymentModeID(id);
                            setPaymentModeError('');
                        }}
                    />
                    {paymentModeError && (
                        <Typography variant="caption" color="error" sx={{ mt: 0.75, display: 'block', fontWeight: 500, fontSize: '0.72rem' }}>
                            {paymentModeError}
                        </Typography>
                    )}
                </Box>
            </Stack>

            {/* Actions */}
            <Stack
                direction="row"
                spacing={1.5}
                sx={{
                    px: 3,
                    py: 2,
                    borderTop: `1px solid ${BORDER}`,
                    bgcolor: '#F8FAFD',
                }}
            >
                <Button
                    variant="outlined"
                    onClick={onClose}
                    disabled={loading}
                    sx={{
                        flex: 1,
                        py: 1.1,
                        borderRadius: 2,
                        textTransform: 'none',
                        fontWeight: 600,
                        fontSize: '0.88rem',
                        bgcolor: '#fff',
                    }}
                >
                    Cancel
                </Button>
                <Button
                    variant="contained"
                    onClick={handleCheckout}
                    disabled={loading}
                    startIcon={loading && <CircularProgress size={20} color="inherit" />}
                    sx={{
                        flex: 2,
                        py: 1.1,
                        borderRadius: 2,
                        textTransform: 'none',
                        fontWeight: 700,
                        fontSize: '0.92rem',
                        background: BRAND_GRADIENT,
                        boxShadow: '0 6px 16px rgba(0, 85, 255, 0.25)',
                        '&:hover': {
                            background: BRAND_GRADIENT_HOVER,
                            boxShadow: '0 8px 20px rgba(0, 85, 255, 0.32)',
                        },
                        '&.Mui-disabled': { background: '#E3E8F0', boxShadow: 'none', color: '#8A94A6' },
                    }}
                >
                    {loading ? 'Processing...' : 'Proceed'}
                </Button>
            </Stack>
        </Box>
    );
};

export default ReceiptPrintWrapper;
