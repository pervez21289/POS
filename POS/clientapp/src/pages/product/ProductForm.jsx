import React, { useState, useEffect } from 'react';
import {
    TextField, Button, MenuItem, Switch, FormControlLabel, Typography, Box,
    InputAdornment, Stack, Divider, IconButton, CircularProgress
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { useDispatch } from 'react-redux';
import { useCreateProductMutation, useUpdateProductMutation } from './../../services/productApi';
import { openDrawer } from './../../store/reducers/drawer';
import { showAlert } from './../../store/reducers/alert';
import { useGetCategoriesQuery } from './../../services/categoryApi';

const CURRENCY = '$';
const money = { startAdornment: <InputAdornment position="start">{CURRENCY}</InputAdornment> };

const Section = ({ title, children }) => (
    <Box>
        <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1.5 }}>{title}</Typography>
        <Stack spacing={2}>{children}</Stack>
    </Box>
);

const ProductForm = ({ initialData = null }) => {
    const [product, setProduct] = useState(initialData);
    const [createProduct, { isLoading: isCreating }] = useCreateProductMutation();
    const [updateProduct, { isLoading: isUpdating }] = useUpdateProductMutation();
    const { data: categories = [] } = useGetCategoriesQuery();
    const dispatch = useDispatch();
    const isEdit = Boolean(initialData?.productID);
    const isSaving = isCreating || isUpdating;

    useEffect(() => { setProduct(initialData); }, [initialData]);

    const handleChange = ({ target: { name, value } }) => {
        const next = { ...product, [name]: value };
        const cost = parseFloat(next.costPrice) || 0;

        if (name === 'price' && cost > 0) {
            const discount = cost - (parseFloat(value) || 0);
            next.discountAmount = discount.toFixed(2);
            next.discountPercent = ((discount / cost) * 100).toFixed(2);
        }
        if (name === 'costPrice' && cost > 0) {
            const discount = parseFloat(next.discountAmount) || 0;
            next.discountPercent = ((discount / cost) * 100).toFixed(2);
            next.price = (cost - discount).toFixed(2);
        }
        setProduct(next);
    };

    const close = () => {
        dispatch(openDrawer({ drawerOpen: false }));
        setProduct(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const save = product.productID ? updateProduct : createProduct;
            await save(product).unwrap();
            dispatch(showAlert({ open: true, message: isEdit ? 'Product updated' : 'Product added', severity: 'success' }));
            close();
        } catch {
            dispatch(showAlert({ open: true, message: 'Could not save the product. Check the details and try again.', severity: 'error' }));
        }
    };

    const cost = parseFloat(product?.costPrice) || 0;
    const price = parseFloat(product?.price) || 0;
    const profit = price - cost;
    const field = (name, label, props = {}) => (
        <TextField fullWidth size="small" name={name} label={label}
            value={product?.[name] ?? ''} onChange={handleChange} {...props} />
    );

    return (
        <Box component="form" onSubmit={handleSubmit} sx={{ width: '100%', display: 'flex', flexDirection: 'column', minHeight: '100%' }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ pb: 2 }}>
                <Typography variant="h6" fontWeight={700}>{isEdit ? 'Edit product' : 'Add product'}</Typography>
                <IconButton onClick={close} aria-label="Close"><CloseIcon /></IconButton>
            </Stack>
            <Divider />

            <Stack spacing={3} sx={{ py: 3, flex: 1 }}>
                <Section title="Details">
                    {field('name', 'Product name', { required: true, autoFocus: true })}
                    <TextField select fullWidth size="small" label="Category" name="categoryID"
                        value={categories.length ? product?.categoryID ?? '' : ''} onChange={handleChange}>
                        {categories.map((c) => (
                            <MenuItem key={c.categoryID} value={c.categoryID}>{c.categoryName}</MenuItem>
                        ))}
                    </TextField>
                    {field('barcode', 'Barcode')}
                    {field('description', 'Description', { multiline: true, rows: 3 })}
                </Section>

                <Section title="Pricing">
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                        {field('costPrice', 'Cost price', { type: 'number', InputProps: money, inputProps: { min: 0, step: '0.01' } })}
                        {field('price', 'Selling price', { type: 'number', InputProps: money, inputProps: { min: 0, step: '0.01' } })}
                    </Stack>
                    {cost > 0 && price > 0 && (
                        <Stack direction="row" justifyContent="space-between"
                            sx={{ px: 2, py: 1.5, borderRadius: 2, bgcolor: 'action.hover' }}>
                            <Typography variant="body2">Profit per unit</Typography>
                            <Typography variant="body2" fontWeight={700} color={profit >= 0 ? 'success.main' : 'error.main'}>
                                {profit < 0 ? '-' : ''}{CURRENCY}{Math.abs(profit).toFixed(2)} ({((profit / price) * 100).toFixed(1)}% margin)
                            </Typography>
                        </Stack>
                    )}
                </Section>

                <FormControlLabel label="Active and available for sale"
                    control={<Switch checked={!!product?.isActive}
                        onChange={(e) => setProduct({ ...product, isActive: e.target.checked })} />} />
            </Stack>

            <Stack direction="row" spacing={1.5} justifyContent="flex-end"
                sx={{ position: 'sticky', bottom: 0, py: 2, bgcolor: 'background.paper', borderTop: 1, borderColor: 'divider', zIndex: 1 }}>
                <Button onClick={close} color="inherit">Cancel</Button>
                <Button type="submit" variant="contained" disableElevation disabled={isSaving}
                    startIcon={isSaving && <CircularProgress size={16} color="inherit" />}>
                    {isEdit ? 'Save changes' : 'Add product'}
                </Button>
            </Stack>
        </Box>
    );
};

export default ProductForm;
