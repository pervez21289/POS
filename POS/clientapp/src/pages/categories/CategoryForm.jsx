import React, { useState, useRef } from 'react';
import {
    TextField, Button, Box, Typography, Paper, IconButton, Stack, Tooltip,
    Avatar, InputAdornment, Skeleton, Alert, CircularProgress
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/EditOutlined';
import DeleteIcon from '@mui/icons-material/DeleteOutline';
import SearchIcon from '@mui/icons-material/Search';
import { useDispatch } from 'react-redux';
import {
    useGetCategoriesQuery,
    useCreateCategoryMutation,
    useUpdateCategoryMutation,
    useDeleteCategoryMutation,
} from './../../services/categoryApi';
import { showConfirmDialog } from './../../store/reducers/confirm';
import { showAlert } from './../../store/reducers/alert';

const EMPTY = { categoryID: 0, categoryName: '' };

export default function CategoryForm() {
    const { data: categories = [], isLoading, isError, refetch } = useGetCategoriesQuery();
    const [createCategory, { isLoading: isCreating }] = useCreateCategoryMutation();
    const [updateCategory, { isLoading: isUpdating }] = useUpdateCategoryMutation();
    const [deleteCategory] = useDeleteCategoryMutation();
    const [category, setCategory] = useState(EMPTY);
    const [search, setSearch] = useState('');
    const inputRef = useRef(null);
    const dispatch = useDispatch();

    const isEdit = category.categoryID !== 0;
    const isSaving = isCreating || isUpdating;
    const name = category.categoryName.trim();
    const isDuplicate = categories.some((c) =>
        c.categoryID !== category.categoryID && c.categoryName?.toLowerCase() === name.toLowerCase());
    const rows = categories.filter((c) => c.categoryName?.toLowerCase().includes(search.trim().toLowerCase()));

    const notify = (message, severity = 'success') => dispatch(showAlert({ open: true, message, severity }));
    const reset = () => setCategory(EMPTY);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!name || isDuplicate || isSaving) return;
        try {
            if (isEdit) await updateCategory({ ...category, categoryName: name }).unwrap();
            else await createCategory({ categoryName: name }).unwrap();
            notify(isEdit ? 'Category updated' : 'Category added');
            reset();
            refetch();
        } catch {
            notify('Could not save the category. Try again.', 'error');
        }
    };

    const handleEdit = ({ categoryID, categoryName }) => {
        setCategory({ categoryID, categoryName });
        inputRef.current?.focus();
    };

    const handleDelete = async (id) => {
        try {
            await deleteCategory(id).unwrap();
            if (id === category.categoryID) reset();
            notify('Category deleted');
            refetch();
        } catch {
            notify('Could not delete the category. Products may still be using it.', 'error');
        }
    };

    const requestDelete = (cat) => dispatch(showConfirmDialog({
        title: 'Delete category',
        message: `Are you sure you want to delete "${cat.categoryName}"?`,
        confirmText: 'Delete',
        cancelText: 'Cancel',
        confirmColor: 'error',
        onConfirm: async () => handleDelete(cat.categoryID)
    }));

    return (
        <Box sx={{ p: { xs: 1.5, sm: 3 } }}>
            <Box sx={{ mb: 3 }}>
                <Typography variant="h5" component="h1" fontWeight={700}>Categories</Typography>
                <Typography variant="body2" color="text.secondary">Group your products so they are easy to find</Typography>
            </Box>

            <Box sx={{ display: 'grid', gap: 3, alignItems: 'start', gridTemplateColumns: { xs: '1fr', md: '340px 1fr' } }}>
                <Paper component="form" onSubmit={handleSubmit} variant="outlined"
                    sx={{ p: 2.5, borderRadius: 2, borderColor: isEdit ? 'primary.main' : 'divider' }}>
                    <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
                        {isEdit ? 'Edit category' : 'Add category'}
                    </Typography>
                    <TextField fullWidth size="small" label="Category name" required inputRef={inputRef}
                        value={category.categoryName} error={isDuplicate}
                        helperText={isDuplicate ? 'A category with this name already exists' : ' '}
                        onChange={(e) => setCategory({ ...category, categoryName: e.target.value })} />
                    <Stack direction="row" spacing={1} justifyContent="flex-end" sx={{ mt: 1 }}>
                        {isEdit && <Button color="inherit" onClick={reset}>Cancel</Button>}
                        <Button type="submit" variant="contained" disableElevation
                            disabled={!name || isDuplicate || isSaving}
                            startIcon={isSaving ? <CircularProgress size={16} color="inherit" /> : !isEdit && <AddIcon />}>
                            {isEdit ? 'Save changes' : 'Add category'}
                        </Button>
                    </Stack>
                </Paper>

                <Paper variant="outlined" sx={{ borderRadius: 2, overflow: 'hidden' }}>
                    <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }}
                        spacing={1.5} sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
                        <Typography variant="subtitle1" fontWeight={700}>All categories ({categories.length})</Typography>
                        <TextField size="small" placeholder="Search categories" value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }} />
                    </Stack>

                    {isLoading ? (
                        <Box sx={{ p: 2 }}>
                            {[0, 1, 2, 3].map((i) => <Skeleton key={i} height={48} />)}
                        </Box>
                    ) : isError ? (
                        <Alert severity="error" sx={{ m: 2 }}
                            action={<Button color="inherit" size="small" onClick={refetch}>Retry</Button>}>
                            Could not load categories
                        </Alert>
                    ) : rows.length === 0 ? (
                        <Typography color="text.secondary" align="center" sx={{ p: 4 }}>
                            {categories.length === 0 ? 'No categories yet. Add your first one.' : 'No categories match your search.'}
                        </Typography>
                    ) : (
                        rows.map((cat) => (
                            <Stack key={cat.categoryID} direction="row" alignItems="center" spacing={1.5}
                                sx={{
                                    px: 2, py: 1.25, borderBottom: 1, borderColor: 'divider',
                                    bgcolor: cat.categoryID === category.categoryID ? 'action.selected' : 'transparent',
                                    '&:hover': { bgcolor: 'action.hover' }, '&:last-child': { borderBottom: 0 }
                                }}>
                                <Avatar variant="rounded" sx={{ width: 36, height: 36, fontSize: 15, bgcolor: 'action.selected', color: 'text.primary' }}>
                                    {cat.categoryName?.charAt(0).toUpperCase()}
                                </Avatar>
                                <Typography variant="body2" fontWeight={600} noWrap sx={{ flex: 1 }}>{cat.categoryName}</Typography>
                                <Tooltip title="Edit">
                                    <IconButton size="small" aria-label={`Edit ${cat.categoryName}`} onClick={() => handleEdit(cat)}>
                                        <EditIcon fontSize="small" />
                                    </IconButton>
                                </Tooltip>
                                <Tooltip title="Delete">
                                    <IconButton size="small" color="error" aria-label={`Delete ${cat.categoryName}`} onClick={() => requestDelete(cat)}>
                                        <DeleteIcon fontSize="small" />
                                    </IconButton>
                                </Tooltip>
                            </Stack>
                        ))
                    )}
                </Paper>
            </Box>
        </Box>
    );
}
