import React, { useState, useMemo, useEffect } from 'react';
import {
    TextField, Box, IconButton, Paper, Typography, Button, Chip, Stack,
    Tooltip, Avatar, InputAdornment, ToggleButton, ToggleButtonGroup,
    Skeleton, useTheme, useMediaQuery
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/DeleteOutline';
import EditIcon from '@mui/icons-material/EditOutlined';
import InventoryIcon from '@mui/icons-material/Inventory2Outlined';
import SearchIcon from '@mui/icons-material/Search';
import ImageIcon from '@mui/icons-material/AddPhotoAlternateOutlined';
import { DataGrid } from '@mui/x-data-grid';
import debounce from 'lodash/debounce';
import { useDispatch } from 'react-redux';
import ProductInventoryManager from './ProductInventoryManager';
import ProductForm from './ProductForm';
import ProductImageUploadDialog from './ProductImageUploadDialog';
import { setDrawerComponent } from './../../store/reducers/drawer';
import { useGetProductsQuery, useDeleteProductMutation } from './../../services/productApi';
import { showConfirmDialog } from './../../store/reducers/confirm';
import { showAlert } from './../../store/reducers/alert';

const CURRENCY = '$';
const LOW_STOCK = 10;

const stockState = (stock = 0) =>
    stock <= 0 ? { label: 'Out of stock', color: 'error' }
        : stock <= LOW_STOCK ? { label: 'Low', color: 'warning' }
            : { label: 'In stock', color: 'success' };

const StockChip = ({ stock = 0 }) => {
    const { label, color } = stockState(stock);
    return <Chip size="small" variant="outlined" color={color} label={`${stock} · ${label}`} />;
};

const StatusChip = ({ active }) => (
    <Chip size="small" label={active ? 'Active' : 'Inactive'} color={active ? 'success' : 'default'} />
);

const ProductManager = () => {
    const [searchText, setSearchText] = useState('');
    const [filter, setFilter] = useState('all');
    const { data: products = [], isLoading, isFetching, refetch } =
        useGetProductsQuery(searchText, { refetchOnMountOrArgChange: true });
    const [deleteProduct] = useDeleteProductMutation();
    const isMobile = useMediaQuery(useTheme().breakpoints.down('sm'));
    const dispatch = useDispatch();
    const [uploadProduct, setUploadProduct] = useState(null);

    const debouncedSearch = useMemo(() => debounce((v) => setSearchText(v.trim().toLowerCase()), 300), []);
    useEffect(() => () => debouncedSearch.cancel(), [debouncedSearch]);

    const openPanel = (DrawerComponentChild, drawerProps) =>
        dispatch(setDrawerComponent({ DrawerComponentChild, drawerProps, drawerOpen: true }));
    const openForm = (row) => openPanel(ProductForm, { initialData: row ? { ...row } : null });
    const openInventory = (row) => openPanel(ProductInventoryManager, { product: row });

    const handleDelete = async (id) => {
        try {
            await deleteProduct(id).unwrap();
            dispatch(showAlert({ open: true, message: 'Product deleted', severity: 'success' }));
        } catch {
            dispatch(showAlert({ open: true, message: 'Could not delete the product', severity: 'error' }));
        }
    };

    const requestDelete = (p) => dispatch(showConfirmDialog({
        title: 'Delete product',
        message: `Are you sure you want to delete "${p.name}"?`,
        confirmText: 'Delete',
        cancelText: 'Cancel',
        confirmColor: 'error',
        onConfirm: async () => handleDelete(p.productID)
    }));

    const filters = {
        all: () => true,
        low: (p) => p.stock > 0 && p.stock <= LOW_STOCK,
        out: (p) => !(p.stock > 0),
        inactive: (p) => !p.isActive
    };
    const rows = products.filter(filters[filter]);
    const labels = { all: 'All', low: 'Low stock', out: 'Out of stock', inactive: 'Inactive' };

    const actions = (row) => (
        <Stack direction="row" spacing={0.5} alignItems="center">
            {[
                ['Edit', <EditIcon fontSize="small" />, () => openForm(row)],
                ['Manage stock', <InventoryIcon fontSize="small" />, () => openInventory(row)],
                ['Upload image', <ImageIcon fontSize="small" />, () => setUploadProduct(row)],
                ['Delete', <DeleteIcon fontSize="small" />, () => requestDelete(row), 'error']
            ].map(([title, icon, onClick, color]) => (
                <Tooltip key={title} title={title}>
                    <IconButton size="small" aria-label={title} onClick={onClick} color={color || 'default'}>{icon}</IconButton>
                </Tooltip>
            ))}
        </Stack>
    );

    const identity = (p) => (
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ height: '100%', minWidth: 0 }}>
            <Avatar variant="rounded" sx={{ width: 36, height: 36, bgcolor: 'action.selected', color: 'text.primary', fontSize: 15 }}>
                {p.name?.charAt(0).toUpperCase()}
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" fontWeight={600} noWrap>{p.name}</Typography>
                <Typography variant="caption" color="text.secondary" display="block" noWrap>
                    {p.barcode || 'No barcode'}
                </Typography>
            </Box>
        </Stack>
    );

    const formatPrice = (v) => `${CURRENCY}${Number(v || 0).toFixed(2)}`;

    const columns = [
        { field: 'name', headerName: 'Product', flex: 1.5, minWidth: 240, renderCell: ({ row }) => identity(row) },
        { field: 'stock', headerName: 'Stock', type: 'number', flex: 0.7, minWidth: 150, renderCell: ({ value }) => <StockChip stock={value} /> },
        { field: 'price', headerName: 'Price', type: 'number', flex: 0.5, minWidth: 100, renderCell: ({ value }) => formatPrice(value) },
        { field: 'isActive', headerName: 'Status', flex: 0.5, minWidth: 110, renderCell: ({ value }) => <StatusChip active={value} /> },
        { field: 'actions', headerName: 'Actions', minWidth: 170, sortable: false, filterable: false, align: 'right', headerAlign: 'right', renderCell: ({ row }) => actions(row) }
    ];

    return (
        <Box sx={{ p: { xs: 1.5, sm: 3 } }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={2} sx={{ mb: 3 }}>
                <Box>
                    <Typography variant="h5" component="h1" fontWeight={700}>Products</Typography>
                    <Typography variant="body2" color="text.secondary">Manage your catalogue, prices and stock</Typography>
                </Box>
                <Button variant="contained" disableElevation startIcon={<AddIcon />} onClick={() => openForm(null)}
                    sx={{ textTransform: 'none', fontWeight: 600 }}>
                    Add product
                </Button>
            </Stack>

            <Paper variant="outlined" sx={{ borderRadius: 2, overflow: 'hidden' }}>
                <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} justifyContent="space-between"
                    sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
                    <TextField size="small" placeholder="Search by name or barcode"
                        onChange={(e) => debouncedSearch(e.target.value)}
                        sx={{ width: { xs: '100%', md: 340 } }}
                        InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }} />
                    <ToggleButtonGroup size="small" exclusive value={filter} onChange={(_, v) => v && setFilter(v)} sx={{ overflowX: 'auto' }}>
                        {Object.keys(labels).map((key) => (
                            <ToggleButton key={key} value={key} sx={{ textTransform: 'none', px: 1.5, whiteSpace: 'nowrap' }}>
                                {labels[key]} ({products.filter(filters[key]).length})
                            </ToggleButton>
                        ))}
                    </ToggleButtonGroup>
                </Stack>

                {isLoading ? (
                    <Box sx={{ p: 2 }}>
                        {[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} height={52} />)}
                    </Box>
                ) : isMobile ? (
                    <Box>
                        {rows.length === 0 && (
                            <Typography color="text.secondary" align="center" sx={{ p: 4 }}>No products found. Try another search or filter.</Typography>
                        )}
                        {rows.map((p) => (
                            <Box key={p.productID} sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
                                <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                                    {identity(p)}
                                    <Typography fontWeight={700}>{formatPrice(p.price)}</Typography>
                                </Stack>
                                <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" sx={{ mt: 1.5, gap: 1 }}>
                                    <Stack direction="row" spacing={1}>
                                        <StockChip stock={p.stock} />
                                        <StatusChip active={p.isActive} />
                                    </Stack>
                                    {actions(p)}
                                </Stack>
                            </Box>
                        ))}
                    </Box>
                ) : (
                    <DataGrid
                        autoHeight
                        rows={rows}
                        columns={columns}
                        loading={isFetching}
                        rowHeight={60}
                        disableRowSelectionOnClick
                        getRowId={(row) => row.productID}
                        initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
                        pageSizeOptions={[10, 25, 50]}
                        localeText={{ noRowsLabel: 'No products found' }}
                        sx={{
                            border: 0,
                            '& .MuiDataGrid-columnHeaderTitle': { fontWeight: 700 },
                            '& .MuiDataGrid-cell': { display: 'flex', alignItems: 'center' },
                            '& .MuiDataGrid-cell--textRight': { justifyContent: 'flex-end' }
                        }}
                    />
                )}
            </Paper>

            <ProductImageUploadDialog
                open={Boolean(uploadProduct)}
                product={uploadProduct}
                onClose={() => setUploadProduct(null)}
                onUploadSuccess={refetch}
            />
        </Box>
    );
};

export default ProductManager;
