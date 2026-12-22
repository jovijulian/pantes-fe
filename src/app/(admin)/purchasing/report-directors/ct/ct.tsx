"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import moment from "moment";
import { toast } from "react-toastify";
import _ from "lodash";
import {
    FileText,
    Download,
    Loader2,
    Package,
    Banknote,
    Hash,
    Inbox,
    Send,
    Archive,
    MousePointerClick,
    Diamond,
    FileClock,
    Check,
    X,
    Wallet,
    ChevronDown,
    ChevronRight
} from "lucide-react";
import Table from "@/components/tables/Table";
import { endpointUrl, httpGet } from "@/../helpers";
import axios from "axios";
import { useRouter } from "next/navigation";
import { FaEye } from "react-icons/fa";
import { useTableFilters } from "@/hooks/useTableFilters";

interface ICTReport {
    id?: number;
    no_order?: string;
    date?: string;
    payment_date?: string;
    nominal?: string;
    staff?: { name: string; };
    code_item?: string;
    order_date?: string;
    receipt_date?: string;
    item_type?: string;
    orderer?: string;
    weight_deposit?: string | null;
    scope?: number;
    sg?: number;
    xray?: number;
    weight?: string;
    cokim?: string;
    supplier?: any;
    work_order_id?: number | null;
    deposit_date?: string;
    purpose?: string;
    qty?: number;
    detail?: ICTReport[];
}


export default function CTReportPage() {
    const [activeTab, setActiveTab] = useState<"1" | "2" | "3" | "4" | null>(null);
    const [subTabStock, setSubTabStock] = useState<"all" | "summary">("all");
    const [reportData, setReportData] = useState<ICTReport[]>([]);
    const [stockDipesanData, setStockDipesanData] = useState<ICTReport[]>([]);
    const [isLoadingReport, setIsLoadingReport] = useState(false);
    const [isExporting, setIsExporting] = useState(false);
    const [notInvoice, setNotInvoice] = useState(0);
    const [lastPage, setLastPage] = useState(1);
    const [count, setCount] = useState(0);
    const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});
    const router = useRouter();
    const DEFAULT_FILTERS = {
        page: 1,
        per_page: 20,
        search: '',
        status: ''
    };

    const { filters, setFilter } = useTableFilters(DEFAULT_FILTERS);
    useEffect(() => {
        if (activeTab) {
            fetchData(activeTab);
        }
    }, [activeTab, subTabStock, filters]);

    const fetchData = async (status: string) => {
        setIsLoadingReport(true);
        setReportData([]);
        setStockDipesanData([]);
        setExpandedRows({});
        try {
            let url = "";
            if (status === "1") {
                url = "report/not-received";
            } else if (status === "2") {
                url = "report/deposited";
            } else if (status === "3") {
                url = "report/stock-final";
            } else if (status === "4") {
                url = "invoice-order?is_invoice=0";
            }

            let params: any = {};
            if (status === "4") {
                params = {
                    ...(filters.search ? { search: filters.search.trim() } : {}),
                    per_page: filters.per_page,
                    page: filters.page,
                    type: 1,
                }
            } else if (status === "3" && subTabStock === "summary") {
                params = {
                    type: 1,
                    group: 1,
                };
            } else {
                params = {
                    type: 1,
                };
            }
            const response = await httpGet(endpointUrl(url), true, params);

            if (response.data && response.data.status === 200) {
                if (status === "4") {
                    const data = response.data.data.data || [];
                    setReportData(data);
                    setNotInvoice(response.data.data.page_info.total_record);
                    setCount(response.data.data.page_info.total_record);
                    setLastPage(response.data.data.page_info.total_pages);
                } else if (status === "3" && subTabStock === "summary") {
                    const resData = response.data.data;
                    if (Array.isArray(resData)) {
                        setReportData(resData);
                        setStockDipesanData([]);
                    } else if (resData && typeof resData === "object") {
                        setReportData(resData.stock || []);
                        setStockDipesanData(resData.stock_dipesan || []);
                    } else {
                        setReportData([]);
                        setStockDipesanData([]);
                    }
                } else {
                    setReportData(response.data.data || []);
                }
            } else {
                toast.error(response.data.message || "Gagal memuat laporan.");
            }
        } catch (error) {
            console.error("Error fetching report:", error);
            toast.error("Terjadi kesalahan saat memuat laporan.");
        } finally {
            setIsLoadingReport(false);
        }
    };

    const handleExport = async () => {
        if (!activeTab || (reportData.length === 0 && stockDipesanData.length === 0)) return;
        setIsExporting(true);

        try {
            let url = "";
            if (activeTab === "1") {
                url = "report/not-received/export";
            } else if (activeTab === "2") {
                url = "report/deposited/export";
            } else if (activeTab === "3") {
                url = "report/stock-final/export";
            } else if (activeTab === "4") {
                url = "invoice-order/export";
            }
            let params: any = {};
            if (activeTab === "4") {
                params = {
                    is_invoice: 0,
                    type: 1,
                }
            } else if (activeTab === "3" && subTabStock === "summary") {
                params = {
                    type: 1,
                    group: 1,
                };
            } else {
                params = {
                    type: 1,
                };
            }
            const response = await axios.post(
                endpointUrl(url),
                params,
                {
                    params: params,
                    responseType: 'blob',
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem('token')}`,
                    },
                }
            );

            const pdfBlob = response.data;
            const blobUrl = URL.createObjectURL(pdfBlob);
            const link = document.createElement('a');
            const contentDisposition = response.headers['content-disposition'];

            let filename = `purchase_order-${moment().format("YYYY-MM-DD")}.pdf`;

            if (contentDisposition) {
                const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
                if (filenameMatch && filenameMatch[1]) {
                    filename = filenameMatch[1];
                }
            }
            link.href = blobUrl;

            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
        } catch (error) {
            console.error("Error saat memproses PDF:", error);
            toast.error("Gagal mengunduh laporan. Silakan coba lagi.");
        } finally {
            setIsExporting(false);
        }
    };

    const summary = useMemo(() => {
        if (!reportData || reportData.length === 0) {
            return { totalData: 0, totalWeight: 0, totalNominal: 0, totalCokim: 0, totalQty: 0 };
        }
        if (activeTab === "3" && subTabStock === "summary") {
            return {
                totalData: reportData.length,
                totalWeight: _.sumBy(reportData, (item) => Number(item.weight || 0)),
                totalQty: _.sumBy(reportData, (item) => Number(item.qty || 0)),
                totalCokim: 0,
                totalNominal: 0
            };
        }
        return {
            totalData: reportData.length,
            totalWeight: _.sumBy(reportData, (item) => Number(item.weight || 0)),
            totalCokim: _.sumBy(reportData, (item) => Number(item.cokim || 0)),
            totalNominal: _.sumBy(reportData, (item) => {
                if (item.nominal) return Number(item.nominal);
                return Number(item.weight || 0) * Number(item.cokim || 0);
            }),
            totalQty: 0
        };
    }, [reportData, activeTab, subTabStock]);

    const formatNumber = (val: string | number) => Number(val).toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const formatRupiah = (val: string | number) => "Rp " + Number(val).toLocaleString('id-ID');

    const toggleRowExpand = useCallback((key: string) => {
        setExpandedRows((prev) => ({
            ...prev,
            [key]: !prev[key],
        }));
    }, []);

    const renderExpandedRow = useCallback((row: ICTReport, prefix: "stock" | "stock_dipesan" = "stock") => {
        if (activeTab !== "3" || subTabStock !== "summary") return null;
        const rowKey = `${prefix}:${row.item_type ?? "__empty__"}`;
        if (!expandedRows[rowKey] || !Array.isArray(row.detail) || row.detail.length === 0) {
            return null;
        }

        return (
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 text-sm">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase">Tanggal Pesan</th>
                                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase">Supplier</th>
                                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase">Kode Barang</th>
                                <th className="px-4 py-2.5 text-right text-xs font-semibold text-gray-500 uppercase">Cokim</th>
                                <th className="px-4 py-2.5 text-right text-xs font-semibold text-gray-500 uppercase">Weight (Gr)</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 bg-white">
                            {row.detail.map((item, idx) => (
                                <tr key={item.code_item || idx} className="hover:bg-gray-50/60">
                                    <td className="px-4 py-2.5 whitespace-nowrap text-gray-700">
                                        {item.order_date ? moment(item.order_date).format("DD MMM YYYY") : "-"}
                                    </td>
                                    <td className="px-4 py-2.5 whitespace-nowrap text-gray-700 uppercase">
                                        {typeof item.supplier === "object" ? item.supplier?.name : (item.supplier || "-")}
                                    </td>
                                    <td className="px-4 py-2.5 whitespace-nowrap font-mono font-semibold text-gray-800">
                                        {item.code_item || "-"}
                                    </td>
                                    <td className="px-4 py-2.5 whitespace-nowrap text-right text-gray-700">
                                        {item.cokim ? formatNumber(item.cokim) : "-"}
                                    </td>
                                    <td className="px-4 py-2.5 whitespace-nowrap text-right font-bold text-gray-800">
                                        {item.weight ? formatNumber(item.weight) : "0"}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        );
    }, [activeTab, subTabStock, expandedRows]);

    const buildSummaryColumns = useCallback((prefix: "stock" | "stock_dipesan") => [
        {
            id: "expand",
            header: "",
            cell: ({ row }: { row: ICTReport }) => {
                const hasDetail = Array.isArray(row.detail) && row.detail.length > 0;
                if (!hasDetail) return null;
                const rowKey = `${prefix}:${row.item_type ?? "__empty__"}`;
                const isExpanded = !!expandedRows[rowKey];
                return (
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            toggleRowExpand(rowKey);
                        }}
                        className="p-1.5 rounded-md hover:bg-gray-100 text-gray-600 transition-colors cursor-pointer"
                        aria-label={isExpanded ? "Collapse detail" : "Expand detail"}
                    >
                        {isExpanded ? (
                            <ChevronDown className="w-4 h-4 text-blue-600" />
                        ) : (
                            <ChevronRight className="w-4 h-4 text-gray-500" />
                        )}
                    </button>
                );
            }
        },
        {
            id: "item_type",
            header: "Jenis Barang",
            accessorKey: "item_type",
            cell: ({ row }: { row: ICTReport }) => <div className="text-sm capitalize font-semibold text-gray-800">{row.item_type || "-"}</div>
        },
        {
            id: "qty",
            header: "QTY",
            accessorKey: "qty",
            cell: ({ row }: { row: ICTReport }) => <div className="text-sm font-bold text-gray-800">{row.qty !== undefined && row.qty !== null ? Number(row.qty).toLocaleString('id-ID') : "0"}</div>
        },
        {
            id: "weight",
            header: "Berat (Gr)",
            accessorKey: "weight",
            cell: ({ row }: { row: ICTReport }) => <div className="text-sm font-bold text-gray-800">{row.weight ? formatNumber(row.weight) : "0"}</div>
        }
    ], [expandedRows, toggleRowExpand]);

    const activeTabsList = [
        { id: "1", label: "Belum Terima", icon: Inbox },
        { id: "2", label: "Setor", icon: Send },
        { id: "3", label: "Stok Akhir", icon: Archive },
        { id: "4", label: "Belum Faktur", icon: FileClock },
    ] as const;

    const columns = useMemo(() => {
        if (activeTab === "1") {
            return [
                {
                    id: "date",
                    header: "TANGGAL PESAN",
                    accessorKey: "date",
                    cell: ({ row }: { row: ICTReport }) => (
                        <div className="font-medium text-gray-800">
                            {row.date ? moment(row.date).format("DD/MM/YYYY") : "-"}
                        </div>
                    )
                },
                {
                    id: "no_order",
                    header: "NO ORDER",
                    accessorKey: "no_order",
                    cell: ({ row }: { row: ICTReport }) => (
                        <span className="text-sm font-mono text-blue-600 bg-blue-50 px-2 py-1 rounded border border-blue-100">
                            {row.no_order || "-"}
                        </span>
                    )
                },
                {
                    id: "staff",
                    header: "PEMESAN",
                    cell: ({ row }: { row: ICTReport }) => (
                        <div className="text-sm text-gray-600 capitalize">{row.staff?.name || "-"}</div>
                    )
                },
                {
                    id: "supplier",
                    header: "SUPPLIER",
                    cell: ({ row }: { row: ICTReport }) => (
                        <div className="text-sm text-gray-700 font-medium uppercase">
                            {typeof row.supplier === 'object' ? row.supplier?.name : (row.supplier || "-")}
                        </div>
                    )
                },
                {
                    id: "cokim",
                    header: "COKIM",
                    accessorKey: "cokim",
                    cell: ({ row }: { row: ICTReport }) => (
                        <div className="text-sm text-gray-600">{row.cokim ? formatNumber(row.cokim) : "-"}</div>
                    )
                },
                {
                    id: "weight",
                    header: "BERAT (GR)",
                    accessorKey: "weight",
                    cell: ({ row }: { row: ICTReport }) => (
                        <div className="text-sm font-bold text-gray-800">{row.weight ? formatNumber(row.weight) : "0"}</div>
                    )
                },
                {
                    id: "nominal",
                    header: "NOMINAL",
                    accessorKey: "nominal",
                    cell: ({ row }: { row: ICTReport }) => (
                        <div className="text-sm font-bold text-emerald-600">{row.nominal ? formatRupiah(row.nominal) : "-"}</div>
                    )
                },
                {
                    id: "payment_date",
                    header: "TGL BAYAR",
                    accessorKey: "payment_date",
                    cell: ({ row }: { row: ICTReport }) => (
                        <div className="font-medium text-gray-800">
                            {row.payment_date ? moment(row.payment_date).format("DD/MM/YYYY") : "-"}
                        </div>
                    )
                },
                {
                    id: "work_order_id",
                    header: "Punya Surat Jalan",
                    accessorKey: "work_order_id",
                    cell: ({ row }: { row: ICTReport }) => (
                        <div className="font-medium text-gray-800 text-center">
                            {row.work_order_id ? (
                                <Check className="text-green-600 w-5 h-5" />
                            ) : (
                                <X className="text-red-600 w-5 h-5" />
                            )}
                        </div>
                    ),
                }
            ];
        }
        if (activeTab === "2") {
            return [
                // {
                //     id: "order_date",
                //     header: "TGL PESAN",
                //     accessorKey: "order_date",
                //     cell: ({ row }: { row: ICTReport }) => (
                //         <div className="font-medium text-gray-800">
                //             {row.order_date ? moment(row.order_date).format("DD/MM/YYYY") : "-"}
                //         </div>
                //     )
                // },
                {
                    id: "receipt_date",
                    header: "TGL TERIMA",
                    accessorKey: "receipt_date",
                    cell: ({ row }: { row: ICTReport }) => (
                        <div className="font-medium text-gray-800">
                            {row.receipt_date ? moment(row.receipt_date).format("DD/MM/YYYY") : "-"}
                        </div>
                    )
                },
                {
                    id: "deposit_date",
                    header: "TGL SETOR",
                    accessorKey: "deposit_date",
                    cell: ({ row }: { row: ICTReport }) => (
                        <div className="font-medium text-gray-800">
                            {row.deposit_date ? moment(row.deposit_date).format("DD/MM/YYYY") : "-"}
                        </div>
                    )
                },
                {
                    id: "code_item",
                    header: "KODE BARANG",
                    accessorKey: "code_item",
                    cell: ({ row }: { row: ICTReport }) => (
                        <span className="text-sm font-mono text-blue-600 bg-blue-50 px-2 py-1 rounded border border-blue-100">
                            {row.code_item || "-"}
                        </span>
                    )
                },
                {
                    id: "item_type",
                    header: "JENIS BARANG",
                    accessorKey: "item_type",
                    cell: ({ row }: { row: ICTReport }) => (
                        <span className="text-sm text-gray-600 capitalize">{row.item_type || "-"}</span>
                    )
                },
                {
                    id: "orderer",
                    header: "PEMESAN",
                    accessorKey: "orderer",
                    cell: ({ row }: { row: ICTReport }) => (
                        <div className="text-sm text-gray-600 capitalize">{row.orderer || "-"}</div>
                    )
                },
                {
                    id: "supplier",
                    header: "SUPPLIER",
                    accessorKey: "supplier",
                    cell: ({ row }: { row: ICTReport }) => (
                        <div className="text-sm text-gray-700 font-medium uppercase">
                            {typeof row.supplier === 'object' ? row.supplier?.name : (row.supplier || "-")}
                        </div>
                    )
                },
                {
                    id: "purpose",
                    header: "Tujuan",
                    accessorKey: "purpose",
                    cell: ({ row }: { row: ICTReport }) => (
                        <div className="text-sm text-gray-600 capitalize">{row.purpose || "-"}</div>
                    )
                },
                {
                    id: "weight",
                    header: "BERAT (GR)",
                    accessorKey: "weight",
                    cell: ({ row }: { row: ICTReport }) => (
                        <div className="text-sm font-bold text-gray-800">{row.weight ? formatNumber(row.weight) : "0"}</div>
                    )
                },
                {
                    id: "cokim",
                    header: "COKIM",
                    accessorKey: "cokim",
                    cell: ({ row }: { row: ICTReport }) => (
                        <div className="text-sm text-gray-600">{row.cokim ? formatNumber(row.cokim) : "-"}</div>
                    )
                },
                {
                    id: "sg_scope_xray",
                    header: "SG / SCOPE / X-RAY",
                    cell: ({ row }: { row: ICTReport }) => (
                        <div className="text-xs text-gray-500 font-medium tracking-wide">
                            <span className="text-gray-800">{row.sg || 0}</span> / <span className="text-gray-800">{row.scope || 0}</span> / <span className="text-gray-800">{row.xray || 0}</span>
                        </div>
                    )
                }
            ];
        }

        if (activeTab === "3") {
            if (subTabStock === "summary") {
                return buildSummaryColumns("stock");
            }
            return [
                {
                    id: "code_item",
                    header: "Kode Barang",
                    accessorKey: "code_item",
                    cell: ({ row }: { row: any }) => (
                        <span className="text-sm font-mono font-bold text-gray-800">
                            {row.code_item || "-"}
                        </span>
                    )
                },
                {
                    id: "dates",
                    header: "Tanggal",
                    cell: ({ row }: { row: any }) => {
                        const format = (date: string) =>
                            date ? moment(date).format("DD MMM YYYY") : "-";

                        return (
                            <div className="text-sm grid grid-cols-1 gap-x-6 gap-y-1 min-w-[200px]">
                                <div className="flex gap-1">
                                    <span className="font-semibold ">Pesan:</span>
                                    <span>{format(row.order_date)}</span>
                                </div>

                                <div className="flex gap-1">
                                    <span className="font-semibold ">Surat Jalan:</span>
                                    <span>{format(row.wo_date)}</span>
                                </div>

                                <div className="flex gap-1">
                                    <span className="font-semibold ">Datang:</span>
                                    <span>{format(row.receipt_date)}</span>
                                </div>

                                <div className="flex gap-1">
                                    <span className="font-semibold ">Setor:</span>
                                    <span>{format(row.deposit_date)}</span>
                                </div>
                            </div>
                        );
                    }
                },
                {
                    id: "item_type",
                    header: "Jenis Barang",
                    accessorKey: "item_type",
                    cell: ({ row }: { row: any }) => <div className="text-sm capitalize">{row.item_type || "-"}</div>
                },
                {
                    id: "supplier",
                    header: "Supplier",
                    cell: ({ row }: { row: any }) => (
                        <div className="text-sm uppercase">
                            {typeof row.supplier === 'object' ? row.supplier?.name : (row.supplier || "-")}
                        </div>
                    )
                },
                {
                    id: "orderer",
                    header: "Pemesan",
                    cell: ({ row }: { row: any }) => <div className="text-sm capitalize">{row.orderer || row.staff?.name || "-"}</div>
                },
                {
                    id: "weight",
                    header: "(Grm)",
                    accessorKey: "weight",
                    cell: ({ row }: { row: any }) => <div className="text-sm font-bold">{row.weight ? formatNumber(row.weight) : "0"}</div>
                },
                {
                    id: "setor",
                    header: "Setor",
                    accessorKey: "weight_deposit",
                    cell: ({ row }: { row: any }) => <div className="text-sm">{row.weight_deposit ? formatNumber(row.weight_deposit) : "-"}</div>
                },
                {
                    id: "cokim",
                    header: "Cokim",
                    accessorKey: "cokim",
                    cell: ({ row }: { row: any }) => <div className="text-sm">{row.cokim ? formatNumber(row.cokim) : "-"}</div>
                },
                {
                    id: "sg_scope_xray",
                    header: "SG / SCOPE / X-RAY",
                    cell: ({ row }: { row: ICTReport }) => (
                        <div className="text-xs text-gray-500 font-medium tracking-wide">
                            <span className="text-gray-800">{row.sg || 0}</span> / <span className="text-gray-800">{row.scope || 0}</span> / <span className="text-gray-800">{row.xray || 0}</span>
                        </div>
                    )
                },
                // {
                //     id: "sg",
                //     header: "SG",
                //     accessorKey: "sg",
                //     cell: ({ row }: { row: any }) => <div className="text-sm">{row.sg || 0}</div>
                // },
                // {
                //     id: "scope",
                //     header: "Scope",
                //     accessorKey: "scope",
                //     cell: ({ row }: { row: any }) => <div className="text-sm">{row.scope || 0}</div>
                // },
                // {
                //     id: "xray",
                //     header: "XRay",
                //     accessorKey: "xray",
                //     cell: ({ row }: { row: any }) => <div className="text-sm">{row.xray || 0}</div>
                // }
            ];
        }
        if (activeTab === "4") {
            return [
                {
                    id: "action",
                    header: "Aksi",
                    cell: ({ row }: { row: any }) => {
                        const data = row;

                        const handleClick = (e: any) => {
                            e.stopPropagation();
                            router.push(`/purchasing/orders/${data.id}`);
                        };
                        return (
                            <div className="flex gap-2">
                                <button
                                    onClick={handleClick}
                                    className="p-2 rounded-md bg-gray-100 hover:bg-gray-200"
                                >
                                    <FaEye className="w-4 h-4" />
                                </button>
                            </div>
                        );
                    },
                },
                {
                    id: "no_order",
                    header: "No. Order",
                    accessorKey: "no_order",
                    cell: ({ row }: any) => (
                        <span className="font-medium">{row.no_order}</span>
                    ),
                },
                {
                    id: "name_supplier",
                    header: "Nama Supplier",
                    accessorKey: "name_supplier",
                    cell: ({ row }: any) => {
                        const data = row;
                        return (
                            <span>
                                {data?.supplier?.name}
                            </span>
                        );
                    }
                },
                {
                    id: "date",
                    header: "Tanggal",
                    cell: ({ row }: any) => (
                        <span>
                            {moment(row.date).format("DD MMM YYYY")}
                        </span>
                    ),
                },
                // 💰 DPP
                {
                    id: "dpp",
                    header: "DPP",
                    cell: ({ row }: any) => (
                        <span>
                            {formatRupiah(row.dpp_nominal)}
                        </span>
                    ),
                },
                {
                    id: "pph",
                    header: "PPH",
                    cell: ({ row }: any) => (
                        <span>
                            {formatRupiah(row.pph)}
                        </span>
                    ),
                },
                {
                    id: "nominal",
                    header: "Nominal",
                    cell: ({ row }: any) => (
                        <span>
                            {formatRupiah(row.nominal)}
                        </span>
                    ),
                },
            ];
        }

        return [];
    }, [activeTab, subTabStock, router, buildSummaryColumns]);

    const stockDipesanColumns = useMemo(() => {
        if (activeTab === "3" && subTabStock === "summary") {
            return buildSummaryColumns("stock_dipesan");
        }
        return [];
    }, [activeTab, subTabStock, buildSummaryColumns]);

    const handlePageChange = (page: number) => {
        setFilter("page", page);
    };

    const handlePerPageChange = (newPerPage: number) => {
        setFilter("per_page", newPerPage);
        setFilter("page", 1);
    };
    const clearFilters = () => {
        setFilter("search", '');
        setFilter("page", 1);
        setFilter("per_page", 20);
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                        <FileText className="w-6 h-6 text-blue-600" />
                        Laporan Status CT
                    </h1>
                    <p className="text-gray-500 text-sm mt-1">Pilih status di bawah untuk melihat laporan instan.</p>
                </div>
                <button
                    onClick={handleExport}
                    disabled={isExporting || (reportData.length === 0 && stockDipesanData.length === 0) || isLoadingReport || !activeTab}
                    className="flex items-center gap-2 px-4 py-2 cursor-pointer bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 shadow-sm transition-all disabled:opacity-50"
                >
                    {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4 text-red-500" />}
                    Export PDF
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 w-full">
                {activeTabsList.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            onClick={() => {
                                setActiveTab(tab.id as "1" | "2" | "3" | "4");
                                setSubTabStock("all");
                                clearFilters();
                            }}
                            disabled={isLoadingReport}
                            className={`
                                relative flex flex-col items-center justify-center gap-3 p-6 rounded-2xl transition-all duration-200 outline-none
                                ${isActive
                                    ? 'bg-blue-50 border-2 border-blue-600 shadow-md text-blue-700 scale-[1.02] z-10'
                                    : 'bg-white border-2 border-gray-100 shadow-sm text-gray-500 hover:border-blue-300 hover:text-blue-600 hover:shadow-md'
                                }
                                ${isLoadingReport ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}
                            `}
                        >
                            <div className={`p-4 rounded-full transition-colors ${isActive ? 'bg-blue-200/50' : 'bg-gray-50'}`}>
                                <Icon className={`w-8 h-8 ${isActive ? 'text-blue-700' : 'text-gray-400'}`} />
                            </div>
                            <span className="text-lg font-bold">{tab.label}</span>

                            {isActive && (
                                <div className="absolute top-4 right-4 w-3 h-3 bg-blue-600 rounded-full animate-pulse" />
                            )}
                        </button>
                    );
                })}
            </div>

            {!activeTab ? (
                <div className="bg-white rounded-xl border border-dashed border-gray-300 shadow-sm flex flex-col items-center justify-center text-center min-h-[400px] p-8 animate-in fade-in zoom-in-95 duration-500">
                    <div className="w-16 h-16 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center mb-4">
                        <MousePointerClick className="w-8 h-8" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-800 mb-2">Pilih Status Laporan</h3>
                    <p className="text-gray-500 max-w-md">
                        Silakan klik salah satu tab di atas (<b>Belum Terima</b>, <b>Setor</b>, <b>Stok Akhir</b> atau <b>Belum Faktur</b>) untuk menampilkan data rekap laporan.
                    </p>
                </div>
            ) : (
                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    {activeTab !== "4" && (
                        <div
                            className={`grid grid-cols-1 gap-4 ${activeTab === "2" ? "md:grid-cols-2" : "md:grid-cols-3"
                                }`}
                        >
                            <div className="bg-white p-4 rounded-xl border border-blue-100 shadow-sm relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-16 h-16 bg-blue-50 rounded-bl-full -mr-4 -mt-4 z-0"></div>
                                <div className="flex items-center gap-2 mb-1 z-10 relative">
                                    <div className="p-1 bg-blue-100 text-blue-600 rounded-full">
                                        <Hash className="w-4 h-4" />
                                    </div>
                                    <p className="text-xs font-medium text-blue-600 uppercase">Total Data</p>
                                </div>
                                <h3 className="text-2xl font-bold text-blue-700 z-10 relative mt-2">
                                    {isLoadingReport ? "..." : summary.totalData} <span className="text-sm font-normal text-blue-500">Data</span>
                                </h3>
                            </div>

                            {activeTab === "3" && subTabStock === "summary" ? (
                                <>
                                    <div className="bg-white p-4 rounded-xl border border-emerald-100 shadow-sm relative overflow-hidden">
                                        <div className="absolute top-0 right-0 w-16 h-16 bg-emerald-50 rounded-bl-full -mr-4 -mt-4 z-0"></div>
                                        <div className="flex items-center gap-2 mb-1 z-10 relative">
                                            <div className="p-1 bg-emerald-100 text-emerald-600 rounded-full">
                                                <Package className="w-4 h-4" />
                                            </div>
                                            <p className="text-xs font-medium text-emerald-600 uppercase">Total QTY</p>
                                        </div>
                                        <h3 className="text-2xl font-bold text-emerald-700 z-10 relative mt-2">
                                            {isLoadingReport ? "..." : Number(summary.totalQty).toLocaleString('id-ID')} <span className="text-sm font-normal text-emerald-500">Pcs</span>
                                        </h3>
                                    </div>

                                    <div className="bg-white p-4 rounded-xl border border-orange-100 shadow-sm relative overflow-hidden">
                                        <div className="absolute top-0 right-0 w-16 h-16 bg-orange-50 rounded-bl-full -mr-4 -mt-4 z-0"></div>
                                        <div className="flex items-center gap-2 mb-1 z-10 relative">
                                            <div className="p-1 bg-orange-100 text-orange-600 rounded-full">
                                                <Diamond className="w-4 h-4" />
                                            </div>
                                            <p className="text-xs font-medium text-orange-600 uppercase">Total Berat</p>
                                        </div>
                                        <h3 className="text-2xl font-bold text-orange-700 z-10 relative mt-2">
                                            {isLoadingReport ? "..." : formatNumber(summary.totalWeight)} <span className="text-sm font-normal text-orange-500">Gr</span>
                                        </h3>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div className="bg-white p-4 rounded-xl border border-orange-100 shadow-sm relative overflow-hidden">
                                        <div className="absolute top-0 right-0 w-16 h-16 bg-orange-50 rounded-bl-full -mr-4 -mt-4 z-0"></div>
                                        <div className="flex items-center gap-2 mb-1 z-10 relative">
                                            <div className="p-1 bg-orange-100 text-orange-600 rounded-full">
                                                <Package className="w-4 h-4" />
                                            </div>
                                            <p className="text-xs font-medium text-orange-600 uppercase">Total Berat</p>
                                        </div>
                                        <h3 className="text-2xl font-bold text-orange-700 z-10 relative mt-2">
                                            {isLoadingReport ? "..." : formatNumber(summary.totalWeight)} <span className="text-sm font-normal text-orange-500">Gr</span>
                                        </h3>
                                    </div>
                                    {activeTab !== "2" && (
                                        <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 p-4 rounded-xl shadow-lg shadow-emerald-200 relative overflow-hidden text-white">
                                            <div className="absolute top-0 right-0 w-20 h-20 bg-white opacity-10 rounded-bl-full -mr-6 -mt-6 z-0"></div>
                                            <div className="flex items-center gap-2 mb-1 z-10 relative">
                                                <Banknote className="w-4 h-4 text-emerald-100" />
                                                <p className="text-xs font-medium text-emerald-100 uppercase">Total Nominal</p>
                                            </div>
                                            <h3 className="text-2xl font-bold z-10 relative mt-2">
                                                {isLoadingReport ? "..." : formatNumber(summary.totalNominal)}
                                            </h3>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    )}

                    {activeTab === "4" && (
                        <div
                            className={`grid grid-cols-1 gap-4`}
                        >
                            <div className="bg-white p-4 rounded-xl border border-blue-100 shadow-sm relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-16 h-16 bg-blue-50 rounded-bl-full -mr-4 -mt-4 z-0"></div>
                                <div className="flex items-center gap-2 mb-1 z-10 relative">
                                    <div className="p-1 bg-blue-100 text-blue-600 rounded-full">
                                        <Hash className="w-4 h-4" />
                                    </div>
                                    <p className="text-xs font-medium text-blue-600 uppercase">Total Belum Faktur</p>
                                </div>
                                <h3 className="text-2xl font-bold text-blue-700 z-10 relative mt-2">
                                    {isLoadingReport ? "..." : notInvoice} <span className="text-sm font-normal text-blue-500">Data</span>
                                </h3>
                            </div>
                        </div>
                    )}

                    {activeTab === "3" && (
                        <div className="flex justify-start items-center">
                            <div className="flex gap-2 bg-gray-100 p-1 rounded-lg">
                                <button
                                    onClick={() => setSubTabStock("all")}
                                    className={`px-4 py-1.5 text-sm font-semibold rounded-md transition-all cursor-pointer ${
                                        subTabStock === "all"
                                            ? "bg-white text-blue-600 shadow-sm"
                                            : "text-gray-500 hover:text-gray-700"
                                    }`}
                                >
                                    All
                                </button>
                                <button
                                    onClick={() => setSubTabStock("summary")}
                                    className={`px-4 py-1.5 text-sm font-semibold rounded-md transition-all cursor-pointer ${
                                        subTabStock === "summary"
                                            ? "bg-white text-blue-600 shadow-sm"
                                            : "text-gray-500 hover:text-gray-700"
                                    }`}
                                >
                                    Summary
                                </button>
                            </div>
                        </div>
                    )}

                    <div className="space-y-3">
                        {activeTab === "3" && subTabStock === "summary" && (
                            <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                                Stok CT
                            </h2>
                        )}
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                            {isLoadingReport && (
                                <div className="absolute inset-0 bg-white/60 backdrop-blur-sm z-10 flex flex-col items-center justify-center">
                                    <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-2" />
                                    <span className="text-sm font-medium text-gray-600">Memuat data...</span>
                                </div>
                            )}

                            <Table
                                data={reportData}
                                columns={columns}
                                pagination={activeTab === "4" ? true : false}
                                lastPage={activeTab === "4" ? lastPage : undefined}
                                total={activeTab === "4" ? count : undefined}
                                onPageChange={handlePageChange}
                                onPerPageChange={handlePerPageChange}
                                onRowClick={activeTab === "3" && subTabStock === "summary" ? (row: ICTReport) => {
                                    if (Array.isArray(row.detail) && row.detail.length > 0) {
                                        toggleRowExpand(`stock:${row.item_type ?? "__empty__"}`);
                                    }
                                } : undefined}
                                renderExpandedRow={activeTab === "3" && subTabStock === "summary" ? (row: ICTReport) => renderExpandedRow(row, "stock") : undefined}
                                currentPage={filters.page}
                                perPage={filters.per_page}
                            />
                        </div>
                    </div>

                    {activeTab === "3" && subTabStock === "summary" && (
                        <div className="space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                                    Stock Dipesan
                                </h2>
                            </div>
                            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                                {isLoadingReport && (
                                    <div className="absolute inset-0 bg-white/60 backdrop-blur-sm z-10 flex flex-col items-center justify-center">
                                        <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-2" />
                                        <span className="text-sm font-medium text-gray-600">Memuat data...</span>
                                    </div>
                                )}

                                <Table
                                    data={stockDipesanData}
                                    columns={stockDipesanColumns}
                                    pagination={false}
                                    onRowClick={(row: ICTReport) => {
                                        if (Array.isArray(row.detail) && row.detail.length > 0) {
                                            toggleRowExpand(`stock_dipesan:${row.item_type ?? "__empty__"}`);
                                        }
                                    }}
                                    renderExpandedRow={(row: ICTReport) => renderExpandedRow(row, "stock_dipesan")}
                                />
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}