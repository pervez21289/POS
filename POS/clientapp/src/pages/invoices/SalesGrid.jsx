import React, { useEffect, useState } from 'react';
import {
    TextField, Box, Button, Paper, Typography, Stack, Alert, LinearProgress,
    TablePagination, InputAdornment, useMediaQuery
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { DataGrid } from '@mui/x-data-grid';
import { useDispatch } from 'react-redux';
import SaleService from './../../services/SaleService';
import { setDrawerComponent } from './../../store/reducers/drawer';
import SalesReceipt from './../sales/SalesReceipt';
import renderMobileCards, { money, formatTime, isPaidStatus, StatusTag } from './renderMobileCards';

const BRAND = '#1F4D43';
const PAGE_SIZES = [8, 25, 50];
const today = () => new Date().toLocaleDateString('en-CA'); // local yyyy-mm-dd

const SalesGrid = () => {
    const [rows, setRows] = useState([]);
    const [rowCount, setRowCount] = useState(0);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');
    const [date, setDate] = useState('');
    const [reload, setReload] = useState(0);
    const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 8 });
    const dispatch = useDispatch();
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

    const firstPage = () => setPaginationModel((m) => ({ ...m, page: 0 }));
    const changeSearch = (v) => { setSearch(v); firstPage(); };
    const changeDate = (v) => { setDate(v); firstPage(); };

    useEffect(() => {
        let stale = false; // ignore replies from older requests
        const timer = setTimeout(async () => {
            setLoading(true);
            setError('');
            try {
                const res = await SaleService.GetSales({
                    search, date, page: paginationModel.page + 1, pageSize: paginationModel.pageSize
                });
                if (stale) return;
                setRows(res.rows);
                setRowCount(res.total);
            } catch (err) {
                console.error('Error fetching sales:', err);
                if (stale) return;
                setRows([]);
                setRowCount(0);
                setError('Could not load bills. Check your connection and try again.');
            } finally {
                if (!stale) setLoading(false);
            }
        }, search ? 350 : 0);
        return () => { stale = true; clearTimeout(timer); };
    }, [search, date, paginationModel, reload]);

    const handleViewInvoice = async (row) => {
        try {
            const data = await SaleService.GetSalesById(row.saleID);
            dispatch(setDrawerComponent({
                DrawerComponentChild: SalesReceipt,
                drawerProps: { receiptInfo: data },
                drawerOpen: true
            }));
        } catch (err) {
            console.error('Error opening bill:', err);
            setError(`Could not open bill ${row.billNo}. Try again.`);
        }
    };

    const amount = (field, headerName, extra) => ({
        field, headerName, flex: 1, minWidth: 110, sortable: false,
        align: 'right', headerAlign: 'right', valueFormatter: (p) => money(p?.value ?? p), ...extra
    });

    const columns = [
        { field: 'billNo', headerName: 'Bill no.', flex: 1.4, minWidth: 170, sortable: false },
        {
            field: 'customerName', headerName: 'Customer', flex: 1.3, minWidth: 140, sortable: false,
            renderCell: (p) => p.value || 'Walk-in customer'
        },
        {
            field: 'saleTime', headerName: 'Time', flex: 1.1, minWidth: 150, sortable: false,
            renderCell: (p) => formatTime(p.value)
        },
        amount('totalAmount', 'Total'),
        amount('taxAmount', 'Tax'),
        amount('netAmount', 'Net amount', { cellClassName: 'net' }),
        {
            field: 'p_Status', headerName: 'Payment', width: 120, sortable: false,
            renderCell: (p) => <StatusTag status={p.value} />
        },
        {
            field: 'action', headerName: '', width: 110, sortable: false, disableColumnMenu: true,
            renderCell: (p) => (
                <Button size="small" variant="outlined" color="inherit"
                    aria-label={`View bill ${p.row.billNo}`}
                    onClick={(e) => { e.stopPropagation(); handleViewInvoice(p.row); }}>
                    View bill
                </Button>
            )
        }
    ];

    // These cover only the rows on screen, since the API returns one page at a time
    const pageNet = rows.reduce((sum, r) => sum + (Number(r.netAmount) || 0), 0);
    const unpaid = rows.filter((r) => !isPaidStatus(r.p_Status)).length;
    const emptyText = search || date ? 'No bills match these filters.' : 'No bills yet.';

    return (
        <Paper elevation={0} sx={{ width: '100%', border: 1, borderColor: 'divider', borderRadius: 3, overflow: 'hidden' }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={1}
                sx={{ bgcolor: BRAND, color: '#fff', px: { xs: 2, sm: 3 }, py: 2 }}>
                <Box>
                    <Typography variant="h6" fontWeight={700}>Sales bills</Typography>
                    <Typography variant="body2" sx={{ opacity: 0.85 }}>{rowCount} bills found</Typography>
                </Box>
                <Box sx={{ textAlign: { sm: 'right' } }}>
                    <Typography variant="h5" fontWeight={800}>{money(pageNet)}</Typography>
                    <Typography variant="body2" sx={{ opacity: 0.85 }}>
                        Net on this page, {unpaid} unpaid
                    </Typography>
                </Box>
            </Stack>

            <Box sx={{ p: { xs: 1.5, sm: 2 } }}>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mb: 2 }}>
                    <TextField size="small" label="Search bills" value={search}
                        onChange={(e) => changeSearch(e.target.value)}
                        sx={{
                            flex: { sm: 1 },
                            minWidth: { sm: 220 },
                            '& .MuiInputBase-root': { bgcolor: 'background.paper' },
                            '& .MuiInputBase-input': {
                                color: `${theme.palette.text.primary} !important`,
                                WebkitTextFillColor: `${theme.palette.text.primary} !important`,
                                caretColor: theme.palette.text.primary,
                                opacity: 1,
                                minWidth: 0
                            }
                        }}
                        InputProps={{
                            endAdornment: search && (
                                <InputAdornment position="end">
                                    <Button size="small" onClick={() => changeSearch('')}>Clear</Button>
                                </InputAdornment>
                            )
                        }} />
                    <TextField size="small" type="date" label="Date" value={date} InputLabelProps={{ shrink: true }}
                        onChange={(e) => changeDate(e.target.value)} />
                    <Button variant={date === today() ? 'contained' : 'outlined'} onClick={() => changeDate(today())}>
                        Today
                    </Button>
                    <Button disabled={!search && !date} onClick={() => { changeSearch(''); changeDate(''); }}>
                        Reset
                    </Button>
                </Stack>

                {error && (
                    <Alert severity="error" sx={{ mb: 2 }}
                        action={<Button color="inherit" onClick={() => setReload((n) => n + 1)}>Retry</Button>}>
                        {error}
                    </Alert>
                )}

                {isMobile ? (
                    <>
                        {loading && <LinearProgress sx={{ mb: 1 }} />}
                        {!loading && !rows.length && !error && (
                            <Typography align="center" color="text.secondary" sx={{ py: 5 }}>{emptyText}</Typography>
                        )}
                        {renderMobileCards(handleViewInvoice, rows)}
                        <TablePagination component="div" count={rowCount}
                            page={paginationModel.page} rowsPerPage={paginationModel.pageSize}
                            rowsPerPageOptions={PAGE_SIZES} labelRowsPerPage="Rows"
                            onPageChange={(_, page) => setPaginationModel((m) => ({ ...m, page }))}
                            onRowsPerPageChange={(e) => setPaginationModel({ page: 0, pageSize: Number(e.target.value) })} />
                    </>
                ) : (
                    <DataGrid
                        autoHeight
                        rows={rows}
                        columns={columns}
                        getRowId={(row) => row.saleID}
                        loading={loading}
                        rowHeight={56}
                        paginationMode="server"
                        rowCount={rowCount}
                        paginationModel={paginationModel}
                        onPaginationModelChange={setPaginationModel}
                        pageSizeOptions={PAGE_SIZES}
                        onRowClick={(p) => handleViewInvoice(p.row)}
                        disableRowSelectionOnClick
                        localeText={{ noRowsLabel: emptyText }}
                        sx={{
                            borderRadius: 2,
                            fontVariantNumeric: 'tabular-nums',
                            '& .MuiDataGrid-columnHeaderTitle': { fontWeight: 700 },
                            '& .MuiDataGrid-row': { cursor: 'pointer' },
                            '& .net': { fontWeight: 800 }
                        }}
                    />
                )}
            </Box>
        </Paper>
    );
};

export default SalesGrid;
