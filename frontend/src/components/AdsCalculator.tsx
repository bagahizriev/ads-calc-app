import { useState } from "react";
import { Plus, X, Download, Upload, Copy, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import type { CampaignRow, Platform, CampaignData } from "@/types";
import { calculateMetrics, formatCTR, formatCurrency, formatInteger } from "@/lib/calculations";

export function AdsCalculator() {
    const [platform, setPlatform] = useState<Platform>("vk");
    const [rows, setRows] = useState<CampaignRow[]>([{ id: "1", campaignId: "", name: "", budget: 0, impressions: 0, clicks: 0 }]);
    const [showCopyDialog, setShowCopyDialog] = useState(false);
    const [showRowCopyDialog, setShowRowCopyDialog] = useState(false);
    const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
    const [copyOptions, setCopyOptions] = useState({ metrics: false, totals: false, campaignId: false });
    const [rowCopyOptions, setRowCopyOptions] = useState({ metrics: false, campaignId: false });

    // Состояния для генератора случайных значений
    const [showGeneratorDialog, setShowGeneratorDialog] = useState(false);
    const [generatorField, setGeneratorField] = useState<"budget" | "impressions" | "clicks">("budget");
    const [generatorRowId, setGeneratorRowId] = useState<string | null>(null);
    const [generatorMode, setGeneratorMode] = useState<"range" | "metric" | "ctr">("range"); // range, metric (CPC/CPM) или ctr
    const [budgetMetricType, setBudgetMetricType] = useState<"cpc" | "cpm">("cpc"); // Тип метрики для бюджета
    const [rangeFrom, setRangeFrom] = useState<string>("");
    const [rangeTo, setRangeTo] = useState<string>("");
    const [metricValue, setMetricValue] = useState<string>(""); // CPC, CPM или CTR
    const [generatedValue, setGeneratedValue] = useState<number | null>(null);

    // Состояния для генератора полной строки
    const [showFullRowGenerator, setShowFullRowGenerator] = useState(false);
    const [fullRowGeneratorId, setFullRowGeneratorId] = useState<string | null>(null);
    const [fullRowStrategy, setFullRowStrategy] = useState<"budget-cpc" | "budget-cpm" | "impressions-ctr">("budget-cpc");
    const [fullRowRanges, setFullRowRanges] = useState({
        budgetFrom: "",
        budgetTo: "",
        cpcFrom: "",
        cpcTo: "",
        cpmFrom: "",
        cpmTo: "",
        ctrFrom: "",
        ctrTo: "",
        impressionsFrom: "",
        impressionsTo: "",
    });
    const [fullRowPreview, setFullRowPreview] = useState<{
        budget: number;
        impressions: number;
        clicks: number;
        cpc: number;
        cpm: number;
        ctr: number;
    } | null>(null);

    const addRow = () => {
        const newRow: CampaignRow = {
            id: Date.now().toString(),
            campaignId: "",
            name: "",
            budget: 0,
            impressions: 0,
            clicks: 0,
        };
        setRows([...rows, newRow]);
    };

    const deleteRow = (id: string) => {
        if (rows.length > 1) {
            setRows(rows.filter((row) => row.id !== id));
        }
    };

    const updateRow = (id: string, field: keyof CampaignRow, value: string | number) => {
        setRows(rows.map((row) => (row.id === id ? { ...row, [field]: value } : row)));
    };

    const openGenerator = (rowId: string, field: "budget" | "impressions" | "clicks") => {
        setGeneratorRowId(rowId);
        setGeneratorField(field);
        setGeneratorMode("range");

        // Определяем тип метрики по умолчанию для бюджета
        if (field === "budget") {
            const row = rows.find((r) => r.id === rowId);
            // Если есть клики, по умолчанию CPC, иначе CPM
            setBudgetMetricType(row && row.clicks > 0 ? "cpc" : "cpm");
        }

        setRangeFrom("");
        setRangeTo("");
        setMetricValue("");
        setGeneratedValue(null);
        setShowGeneratorDialog(true);
    };

    const generateRandomValue = () => {
        if (generatorMode === "range") {
            // Режим диапазона
            const from = parseFloat(rangeFrom);
            const to = parseFloat(rangeTo);

            if (isNaN(from) || isNaN(to)) {
                alert("Пожалуйста, введите корректные числа");
                return;
            }

            if (from >= to) {
                alert("Значение 'От' должно быть меньше значения 'До'");
                return;
            }

            let value: number;

            if (generatorField === "budget") {
                // Для бюджета генерируем с копейками (2 знака после запятой)
                value = Math.random() * (to - from) + from;
                value = Math.round(value * 100) / 100;
            } else {
                // Для показов и кликов генерируем целые числа
                value = Math.floor(Math.random() * (to - from + 1)) + from;
            }

            setGeneratedValue(value);
        } else if (generatorMode === "metric") {
            // Режим метрики (CPC или CPM)
            const metric = parseFloat(metricValue);

            if (isNaN(metric) || metric <= 0) {
                alert("Пожалуйста, введите корректное значение метрики");
                return;
            }

            if (!generatorRowId) return;

            const row = rows.find((r) => r.id === generatorRowId);

            let value: number;

            if (generatorField === "budget") {
                // Для бюджета можем рассчитать на основе CPC или CPM
                // Проверяем, что есть хотя бы клики или показы
                if (!row || ((!row.clicks || row.clicks <= 0) && (!row.impressions || row.impressions <= 0))) {
                    alert("Для расчета необходимо заполнить клики или показы в этой строке");
                    return;
                }

                // Используем выбранный тип метрики
                if (budgetMetricType === "cpc") {
                    if (!row.clicks || row.clicks <= 0) {
                        alert("Для расчета по CPC необходимо заполнить клики в этой строке");
                        return;
                    }
                    // Рассчитываем бюджет на основе CPC: бюджет = клики * CPC
                    value = row.clicks * metric;
                    value = Math.round(value * 100) / 100; // Округляем до копеек
                } else {
                    if (!row.impressions || row.impressions <= 0) {
                        alert("Для расчета по CPM необходимо заполнить показы в этой строке");
                        return;
                    }
                    // Рассчитываем бюджет на основе CPM: бюджет = (показы / 1000) * CPM
                    value = (row.impressions / 1000) * metric;
                    value = Math.round(value * 100) / 100; // Округляем до копеек
                }
            } else if (generatorField === "clicks") {
                if (!row || !row.budget || row.budget <= 0) {
                    alert("Для расчета необходимо заполнить бюджет в этой строке");
                    return;
                }
                // Рассчитываем клики на основе CPC: клики = бюджет / CPC
                value = Math.floor(row.budget / metric);
            } else if (generatorField === "impressions") {
                if (!row || !row.budget || row.budget <= 0) {
                    alert("Для расчета необходимо заполнить бюджет в этой строке");
                    return;
                }
                // Рассчитываем показы на основе CPM: показы = (бюджет / CPM) * 1000
                value = Math.floor((row.budget / metric) * 1000);
            } else {
                return;
            }

            setGeneratedValue(value);
        } else {
            // Режим CTR
            const ctr = parseFloat(metricValue);

            if (isNaN(ctr) || ctr <= 0 || ctr > 100) {
                alert("Пожалуйста, введите корректное значение CTR (от 0 до 100)");
                return;
            }

            if (!generatorRowId) return;

            const row = rows.find((r) => r.id === generatorRowId);

            let value: number;

            if (generatorField === "clicks") {
                // Рассчитываем клики на основе CTR и показов: клики = (показы * CTR) / 100
                if (!row || !row.impressions || row.impressions <= 0) {
                    alert("Для расчета необходимо заполнить показы в этой строке");
                    return;
                }
                value = Math.floor((row.impressions * ctr) / 100);
            } else if (generatorField === "impressions") {
                // Рассчитываем показы на основе CTR и кликов: показы = (клики * 100) / CTR
                if (!row || !row.clicks || row.clicks <= 0) {
                    alert("Для расчета необходимо заполнить клики в этой строке");
                    return;
                }
                value = Math.floor((row.clicks * 100) / ctr);
            } else {
                return;
            }

            setGeneratedValue(value);
        }
    };

    const applyGeneratedValue = () => {
        if (generatedValue !== null && generatorRowId) {
            updateRow(generatorRowId, generatorField, generatedValue);
            setShowGeneratorDialog(false);
        }
    };

    // Проверяем, доступен ли режим метрики для текущего поля
    const isMetricModeAvailable = () => {
        if (!generatorRowId) return false;
        const row = rows.find((r) => r.id === generatorRowId);

        if (generatorField === "budget") {
            // Для бюджета нужны клики (для CPC) или показы (для CPM)
            return row && (row.clicks > 0 || row.impressions > 0);
        } else if (generatorField === "clicks" || generatorField === "impressions") {
            // Для кликов и показов нужен бюджет
            return row && row.budget > 0;
        }
        return false;
    };

    // Проверяем, доступен ли режим CTR для текущего поля
    const isCtrModeAvailable = () => {
        if (generatorField === "budget") return false;
        if (!generatorRowId) return false;
        const row = rows.find((r) => r.id === generatorRowId);

        if (generatorField === "clicks") {
            // Для кликов нужны показы
            return row && row.impressions > 0;
        } else if (generatorField === "impressions") {
            // Для показов нужны клики
            return row && row.clicks > 0;
        }
        return false;
    };

    // Открыть генератор полной строки
    const openFullRowGenerator = (rowId: string) => {
        setFullRowGeneratorId(rowId);
        setFullRowStrategy("budget-cpc");
        setFullRowRanges({
            budgetFrom: "",
            budgetTo: "",
            cpcFrom: "",
            cpcTo: "",
            cpmFrom: "",
            cpmTo: "",
            ctrFrom: "",
            ctrTo: "",
            impressionsFrom: "",
            impressionsTo: "",
        });
        setFullRowPreview(null);
        setShowFullRowGenerator(true);
    };

    // Генерация случайного числа в диапазоне
    const randomInRange = (from: number, to: number, decimals: number = 0): number => {
        const value = Math.random() * (to - from) + from;
        if (decimals === 0) {
            return Math.floor(value);
        }
        return Math.round(value * 10 ** decimals) / 10 ** decimals;
    };

    // Генерация полной строки
    const generateFullRow = () => {
        try {
            let budget: number, impressions: number, clicks: number, cpc: number, cpm: number, ctr: number;

            if (fullRowStrategy === "budget-cpc") {
                // Стратегия: Бюджет + CPC → Клики + Показы
                const budgetFrom = parseFloat(fullRowRanges.budgetFrom);
                const budgetTo = parseFloat(fullRowRanges.budgetTo);
                const cpcFrom = parseFloat(fullRowRanges.cpcFrom);
                const cpcTo = parseFloat(fullRowRanges.cpcTo);
                const ctrFrom = parseFloat(fullRowRanges.ctrFrom);
                const ctrTo = parseFloat(fullRowRanges.ctrTo);

                if (isNaN(budgetFrom) || isNaN(budgetTo) || isNaN(cpcFrom) || isNaN(cpcTo) || isNaN(ctrFrom) || isNaN(ctrTo)) {
                    alert("Пожалуйста, заполните все поля для выбранной стратегии");
                    return;
                }

                if (budgetFrom >= budgetTo || cpcFrom >= cpcTo || ctrFrom >= ctrTo) {
                    alert("Значения 'От' должны быть меньше значений 'До'");
                    return;
                }

                // Генерируем базовые значения
                budget = randomInRange(budgetFrom, budgetTo, 2);
                cpc = randomInRange(cpcFrom, cpcTo, 2);
                ctr = randomInRange(ctrFrom, ctrTo, 2);

                // Рассчитываем производные
                clicks = Math.floor(budget / cpc);
                impressions = Math.floor((clicks * 100) / ctr);
                cpm = Math.round((budget / impressions) * 1000 * 100) / 100;
            } else if (fullRowStrategy === "budget-cpm") {
                // Стратегия: Бюджет + CPM → Показы + Клики
                const budgetFrom = parseFloat(fullRowRanges.budgetFrom);
                const budgetTo = parseFloat(fullRowRanges.budgetTo);
                const cpmFrom = parseFloat(fullRowRanges.cpmFrom);
                const cpmTo = parseFloat(fullRowRanges.cpmTo);
                const ctrFrom = parseFloat(fullRowRanges.ctrFrom);
                const ctrTo = parseFloat(fullRowRanges.ctrTo);

                if (isNaN(budgetFrom) || isNaN(budgetTo) || isNaN(cpmFrom) || isNaN(cpmTo) || isNaN(ctrFrom) || isNaN(ctrTo)) {
                    alert("Пожалуйста, заполните все поля для выбранной стратегии");
                    return;
                }

                if (budgetFrom >= budgetTo || cpmFrom >= cpmTo || ctrFrom >= ctrTo) {
                    alert("Значения 'От' должны быть меньше значений 'До'");
                    return;
                }

                // Генерируем базовые значения
                budget = randomInRange(budgetFrom, budgetTo, 2);
                cpm = randomInRange(cpmFrom, cpmTo, 2);
                ctr = randomInRange(ctrFrom, ctrTo, 2);

                // Рассчитываем производные
                impressions = Math.floor((budget / cpm) * 1000);
                clicks = Math.floor((impressions * ctr) / 100);
                cpc = Math.round((budget / clicks) * 100) / 100;
            } else {
                // Стратегия: Показы + CTR → Клики + Бюджет
                const impressionsFrom = parseFloat(fullRowRanges.impressionsFrom);
                const impressionsTo = parseFloat(fullRowRanges.impressionsTo);
                const ctrFrom = parseFloat(fullRowRanges.ctrFrom);
                const ctrTo = parseFloat(fullRowRanges.ctrTo);
                const cpcFrom = parseFloat(fullRowRanges.cpcFrom);
                const cpcTo = parseFloat(fullRowRanges.cpcTo);

                if (isNaN(impressionsFrom) || isNaN(impressionsTo) || isNaN(ctrFrom) || isNaN(ctrTo) || isNaN(cpcFrom) || isNaN(cpcTo)) {
                    alert("Пожалуйста, заполните все поля для выбранной стратегии");
                    return;
                }

                if (impressionsFrom >= impressionsTo || ctrFrom >= ctrTo || cpcFrom >= cpcTo) {
                    alert("Значения 'От' должны быть меньше значений 'До'");
                    return;
                }

                // Генерируем базовые значения
                impressions = randomInRange(impressionsFrom, impressionsTo, 0);
                ctr = randomInRange(ctrFrom, ctrTo, 2);
                cpc = randomInRange(cpcFrom, cpcTo, 2);

                // Рассчитываем производные
                clicks = Math.floor((impressions * ctr) / 100);
                budget = Math.round(clicks * cpc * 100) / 100;
                cpm = Math.round((budget / impressions) * 1000 * 100) / 100;
            }

            setFullRowPreview({ budget, impressions, clicks, cpc, cpm, ctr });
        } catch (error) {
            alert("Ошибка при генерации. Проверьте введенные значения.");
        }
    };

    // Применить сгенерированную строку
    const applyFullRow = () => {
        if (!fullRowPreview || !fullRowGeneratorId) return;

        const updatedRows = rows.map((row) => {
            if (row.id === fullRowGeneratorId) {
                return {
                    ...row,
                    budget: fullRowPreview.budget,
                    impressions: fullRowPreview.impressions,
                    clicks: fullRowPreview.clicks,
                };
            }
            return row;
        });

        setRows(updatedRows);
        setShowFullRowGenerator(false);
    };

    const calculateTotals = () => {
        return rows.reduce(
            (acc, row) => ({
                budget: acc.budget + (row.budget || 0),
                impressions: acc.impressions + (row.impressions || 0),
                clicks: acc.clicks + (row.clicks || 0),
            }),
            { budget: 0, impressions: 0, clicks: 0 },
        );
    };

    const exportData = () => {
        // Для VK убираем поле campaignId из экспорта
        const exportRows = platform === "vk" ? rows.map(({ campaignId, ...rest }) => rest) : rows;

        const data: CampaignData = {
            platform,
            rows: exportRows as CampaignRow[],
        };
        const blob = new Blob([JSON.stringify(data, null, 2)], {
            type: "application/json",
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `ads-calc-${platform}-${new Date().toISOString().split("T")[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const importData = () => {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = "application/json";
        input.onchange = (e) => {
            const file = (e.target as HTMLInputElement).files?.[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (event) => {
                    try {
                        const data: CampaignData = JSON.parse(event.target?.result as string);
                        setPlatform(data.platform);
                        // Добавляем campaignId если его нет
                        const importedRows = data.rows.map((row) => ({
                            ...row,
                            campaignId: row.campaignId || "",
                        }));
                        setRows(importedRows);
                    } catch (error) {
                        alert("Ошибка при чтении файла");
                    }
                };
                reader.readAsText(file);
            }
        };
        input.click();
    };

    const copyRowBasic = (row: CampaignRow) => {
        setSelectedRowId(row.id);
        setRowCopyOptions({ metrics: false, campaignId: false });
        setShowRowCopyDialog(true);
    };

    const handleRowCopy = () => {
        const row = rows.find((r) => r.id === selectedRowId);
        if (!row) return;

        let text = "";

        // Добавляем ID кампании в начало, если включена опция и платформа Яндекс
        if (platform === "yandex" && rowCopyOptions.campaignId && row.campaignId) {
            text = `${row.campaignId} | `;
        }

        text += `${row.name} | ${formatCurrency(row.budget)} | ${row.impressions} | ${row.clicks}`;

        if (rowCopyOptions.metrics) {
            const metrics = calculateMetrics(row.budget, row.impressions, row.clicks, platform);
            if (platform === "vk") {
                text += ` | ${formatCurrency(metrics.ecpm)} | ${formatCTR(metrics.ctr, platform)} | ${formatCurrency(metrics.ecpc)}`;
            } else {
                text += ` | ${formatCurrency(metrics.ecpc)} | ${formatCTR(metrics.ctr, platform)}`;
            }
        }

        navigator.clipboard.writeText(text);
        setShowRowCopyDialog(false);
    };

    const openCopyDialog = () => {
        setCopyOptions({ metrics: false, totals: false, campaignId: false });
        setShowCopyDialog(true);
    };

    const handleCopyAll = () => {
        const lines = rows.map((row) => {
            let text = "";

            // Добавляем ID кампании в начало, если включена опция и платформа Яндекс
            if (platform === "yandex" && copyOptions.campaignId && row.campaignId) {
                text = `${row.campaignId} | `;
            }

            text += `${row.name} | ${formatCurrency(row.budget)} | ${row.impressions} | ${row.clicks}`;

            if (copyOptions.metrics) {
                const metrics = calculateMetrics(row.budget, row.impressions, row.clicks, platform);
                if (platform === "vk") {
                    text += ` | ${formatCurrency(metrics.ecpm)} | ${formatCTR(metrics.ctr, platform)} | ${formatCurrency(metrics.ecpc)}`;
                } else {
                    text += ` | ${formatCurrency(metrics.ecpc)} | ${formatCTR(metrics.ctr, platform)}`;
                }
            }

            return text;
        });

        if (copyOptions.totals) {
            let totalLine = "";

            // Для итоговой строки не добавляем ID кампании, только пустую ячейку если опция включена
            if (platform === "yandex" && copyOptions.campaignId) {
                totalLine = " | ";
            }

            totalLine += `Итого | ${formatCurrency(totals.budget)} | ${totals.impressions} | ${totals.clicks}`;

            if (copyOptions.metrics) {
                if (platform === "vk") {
                    totalLine += ` | ${formatCurrency(totalMetrics.ecpm)} | ${formatCTR(totalMetrics.ctr, platform)} | ${formatCurrency(totalMetrics.ecpc)}`;
                } else {
                    totalLine += ` | ${formatCurrency(totalMetrics.ecpc)} | ${formatCTR(totalMetrics.ctr, platform)}`;
                }
            }

            lines.push(totalLine);
        }

        navigator.clipboard.writeText(lines.join("\n"));
        setShowCopyDialog(false);
    };

    const totals = calculateTotals();
    const totalMetrics = calculateMetrics(totals.budget, totals.impressions, totals.clicks, platform);

    return (
        <div className="container mx-auto p-6 max-w-7xl">
            <h1 className="text-3xl font-bold mb-6">Калькулятор рекламной статистики</h1>

            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                    <span className="text-sm font-medium">Платформа:</span>
                    <div className="flex items-center gap-2">
                        <span className={platform === "yandex" ? "font-bold" : ""}>Яндекс</span>
                        <Switch checked={platform === "vk"} onCheckedChange={(checked: boolean) => setPlatform(checked ? "vk" : "yandex")} />
                        <span className={platform === "vk" ? "font-bold" : ""}>VK</span>
                    </div>
                </div>

                <div className="flex gap-2 flex-wrap">
                    <Button onClick={importData} variant="outline" size="sm">
                        <Upload className="w-4 h-4 mr-2" />
                        Импорт
                    </Button>
                    <Button onClick={exportData} variant="outline" size="sm">
                        <Download className="w-4 h-4 mr-2" />
                        Экспорт
                    </Button>
                    <Button onClick={openCopyDialog} variant="outline" size="sm">
                        <Copy className="w-4 h-4 mr-2" />
                        Копировать
                    </Button>
                </div>
            </div>

            <div className="border rounded-lg overflow-hidden">
                <Table>
                    <TableHeader>
                        <TableRow>
                            {platform === "yandex" && <TableHead className="w-[100px]">ID</TableHead>}
                            <TableHead className="w-[200px]">Название</TableHead>
                            <TableHead className="w-[120px]">Бюджет (₽)</TableHead>
                            <TableHead className="w-[120px]">Показы</TableHead>
                            <TableHead className="w-[120px]">Клики</TableHead>
                            {platform === "vk" ? (
                                <>
                                    <TableHead className="w-[100px]">eCPM, ₽</TableHead>
                                    <TableHead className="w-[100px]">CTR, %</TableHead>
                                    <TableHead className="w-[100px]">eCPC, ₽</TableHead>
                                </>
                            ) : (
                                <>
                                    <TableHead className="w-[100px]">CPC, ₽</TableHead>
                                    <TableHead className="w-[100px]">CTR, %</TableHead>
                                </>
                            )}
                            <TableHead className="w-[120px] text-right">Действия</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {rows.map((row) => {
                            const metrics = calculateMetrics(row.budget, row.impressions, row.clicks, platform);
                            return (
                                <TableRow key={row.id}>
                                    {platform === "yandex" && (
                                        <TableCell>
                                            <Input value={row.campaignId || ""} onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateRow(row.id, "campaignId", e.target.value)} placeholder="ID" className="h-8" />
                                        </TableCell>
                                    )}
                                    <TableCell>
                                        <Input value={row.name} onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateRow(row.id, "name", e.target.value)} placeholder="Название кампании" className="h-8" />
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex gap-1 items-center">
                                            <Input type="number" value={row.budget || ""} onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateRow(row.id, "budget", parseFloat(e.target.value) || 0)} placeholder="0" className="h-8 flex-1" min="0" step="0.01" />
                                            <Button variant="ghost" size="sm" onClick={() => openGenerator(row.id, "budget")} className="h-8 w-8 p-0 shrink-0" title="Генератор случайных значений">
                                                <Wand2 className="w-3.5 h-3.5" />
                                            </Button>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex gap-1 items-center">
                                            <Input type="number" value={row.impressions || ""} onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateRow(row.id, "impressions", parseInt(e.target.value) || 0)} placeholder="0" className="h-8 flex-1" min="0" step="1" />
                                            <Button variant="ghost" size="sm" onClick={() => openGenerator(row.id, "impressions")} className="h-8 w-8 p-0 shrink-0" title="Генератор случайных значений">
                                                <Wand2 className="w-3.5 h-3.5" />
                                            </Button>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex gap-1 items-center">
                                            <Input type="number" value={row.clicks || ""} onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateRow(row.id, "clicks", parseInt(e.target.value) || 0)} placeholder="0" className="h-8 flex-1" min="0" step="1" />
                                            <Button variant="ghost" size="sm" onClick={() => openGenerator(row.id, "clicks")} className="h-8 w-8 p-0 shrink-0" title="Генератор случайных значений">
                                                <Wand2 className="w-3.5 h-3.5" />
                                            </Button>
                                        </div>
                                    </TableCell>
                                    {platform === "vk" ? (
                                        <>
                                            <TableCell className="font-mono">{formatCurrency(metrics.ecpm)} ₽</TableCell>
                                            <TableCell className="font-mono">{formatCTR(metrics.ctr, platform)}</TableCell>
                                            <TableCell className="font-mono">{formatCurrency(metrics.ecpc)} ₽</TableCell>
                                        </>
                                    ) : (
                                        <>
                                            <TableCell className="font-mono">{formatCurrency(metrics.ecpc)}</TableCell>
                                            <TableCell className="font-mono">{formatCTR(metrics.ctr, platform)}</TableCell>
                                        </>
                                    )}
                                    <TableCell className="text-right">
                                        <div className="flex gap-1 justify-end">
                                            <Button variant="ghost" size="sm" onClick={() => openFullRowGenerator(row.id)} className="h-8 w-8 p-0" title="Генератор полной строки">
                                                <Wand2 className="w-4 h-4 text-purple-600" />
                                            </Button>
                                            <Button variant="ghost" size="sm" onClick={() => copyRowBasic(row)} className="h-8 w-8 p-0" title="Копировать строку">
                                                <Copy className="w-3 h-3" />
                                            </Button>
                                            <Button variant="ghost" size="sm" onClick={() => deleteRow(row.id)} disabled={rows.length === 1} className="h-8 w-8 p-0" title="Удалить строку">
                                                <X className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            );
                        })}
                    </TableBody>
                    <TableFooter>
                        <TableRow>
                            {platform === "yandex" && <TableCell></TableCell>}
                            <TableCell className="font-semibold">Итого</TableCell>
                            <TableCell className="font-semibold">
                                {formatCurrency(totals.budget)}
                                {platform === "vk" ? " ₽" : ""}
                            </TableCell>
                            <TableCell className="font-semibold">{formatInteger(totals.impressions)}</TableCell>
                            <TableCell className="font-semibold">{formatInteger(totals.clicks)}</TableCell>
                            {platform === "vk" ? (
                                <>
                                    <TableCell className="font-semibold font-mono">{formatCurrency(totalMetrics.ecpm)} ₽</TableCell>
                                    <TableCell className="font-semibold font-mono">{formatCTR(totalMetrics.ctr, platform)}</TableCell>
                                    <TableCell className="font-semibold font-mono">{formatCurrency(totalMetrics.ecpc)} ₽</TableCell>
                                </>
                            ) : (
                                <>
                                    <TableCell className="font-semibold font-mono">{formatCurrency(totalMetrics.ecpc)}</TableCell>
                                    <TableCell className="font-semibold font-mono">{formatCTR(totalMetrics.ctr, platform)}</TableCell>
                                </>
                            )}
                            <TableCell className="text-right"></TableCell>
                        </TableRow>
                    </TableFooter>
                </Table>
            </div>

            <div className="mt-4">
                <Button onClick={addRow} variant="outline" size="sm">
                    <Plus className="w-4 h-4 mr-2" />
                    Добавить строку
                </Button>
            </div>

            {/* Модальное окно для копирования всех строк */}
            <Dialog open={showCopyDialog} onOpenChange={setShowCopyDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Параметры копирования</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        {platform === "yandex" && (
                            <div className="flex items-center space-x-2">
                                <Checkbox id="campaignId" checked={copyOptions.campaignId} onCheckedChange={(checked) => setCopyOptions({ ...copyOptions, campaignId: checked as boolean })} />
                                <label htmlFor="campaignId" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                    Включить ID кампании
                                </label>
                            </div>
                        )}
                        <div className="flex items-center space-x-2">
                            <Checkbox id="metrics" checked={copyOptions.metrics} onCheckedChange={(checked) => setCopyOptions({ ...copyOptions, metrics: checked as boolean })} />
                            <label htmlFor="metrics" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                Включить метрики (CPM, CTR, CPC)
                            </label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <Checkbox id="totals" checked={copyOptions.totals} onCheckedChange={(checked) => setCopyOptions({ ...copyOptions, totals: checked as boolean })} />
                            <label htmlFor="totals" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                Включить итоговую строку
                            </label>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowCopyDialog(false)}>
                            Отмена
                        </Button>
                        <Button onClick={handleCopyAll}>Копировать</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Модальное окно для копирования одной строки */}
            <Dialog open={showRowCopyDialog} onOpenChange={setShowRowCopyDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Параметры копирования строки</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        {platform === "yandex" && (
                            <div className="flex items-center space-x-2">
                                <Checkbox id="rowCampaignId" checked={rowCopyOptions.campaignId} onCheckedChange={(checked) => setRowCopyOptions({ ...rowCopyOptions, campaignId: checked as boolean })} />
                                <label htmlFor="rowCampaignId" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                    Включить ID кампании
                                </label>
                            </div>
                        )}
                        <div className="flex items-center space-x-2">
                            <Checkbox id="rowMetrics" checked={rowCopyOptions.metrics} onCheckedChange={(checked) => setRowCopyOptions({ ...rowCopyOptions, metrics: checked as boolean })} />
                            <label htmlFor="rowMetrics" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                Включить метрики (CPM, CTR, CPC)
                            </label>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowRowCopyDialog(false)}>
                            Отмена
                        </Button>
                        <Button onClick={handleRowCopy}>Копировать</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Модальное окно для генератора случайных значений */}
            <Dialog open={showGeneratorDialog} onOpenChange={setShowGeneratorDialog}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            Генератор случайных значений
                            {generatorField === "budget" && " - Бюджет"}
                            {generatorField === "impressions" && " - Показы"}
                            {generatorField === "clicks" && " - Клики"}
                        </DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        {/* Переключатель режимов */}
                        {(isMetricModeAvailable() || isCtrModeAvailable()) && (
                            <div className="flex flex-col gap-2 p-3 bg-muted rounded-lg">
                                <span className="text-sm font-medium mb-1">Режим:</span>
                                <div className="flex gap-2 flex-wrap">
                                    <Button
                                        variant={generatorMode === "range" ? "default" : "outline"}
                                        size="sm"
                                        onClick={() => {
                                            setGeneratorMode("range");
                                            setGeneratedValue(null);
                                        }}
                                    >
                                        Диапазон
                                    </Button>
                                    {isMetricModeAvailable() && (
                                        <Button
                                            variant={generatorMode === "metric" ? "default" : "outline"}
                                            size="sm"
                                            onClick={() => {
                                                setGeneratorMode("metric");
                                                setGeneratedValue(null);
                                            }}
                                        >
                                            {generatorField === "budget" ? "По CPC/CPM" : generatorField === "clicks" ? "По CPC" : "По CPM"}
                                        </Button>
                                    )}
                                    {isCtrModeAvailable() && (
                                        <Button
                                            variant={generatorMode === "ctr" ? "default" : "outline"}
                                            size="sm"
                                            onClick={() => {
                                                setGeneratorMode("ctr");
                                                setGeneratedValue(null);
                                            }}
                                        >
                                            По CTR
                                        </Button>
                                    )}
                                </div>
                            </div>
                        )}

                        {generatorMode === "range" ? (
                            <>
                                {/* Режим диапазона */}
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label htmlFor="rangeFrom" className="text-sm font-medium mb-2 block">
                                            От
                                        </label>
                                        <Input id="rangeFrom" type="number" value={rangeFrom} onChange={(e) => setRangeFrom(e.target.value)} placeholder="0" min="0" step={generatorField === "budget" ? "0.01" : "1"} />
                                    </div>
                                    <div>
                                        <label htmlFor="rangeTo" className="text-sm font-medium mb-2 block">
                                            До
                                        </label>
                                        <Input id="rangeTo" type="number" value={rangeTo} onChange={(e) => setRangeTo(e.target.value)} placeholder="0" min="0" step={generatorField === "budget" ? "0.01" : "1"} />
                                    </div>
                                </div>
                            </>
                        ) : generatorMode === "metric" ? (
                            <>
                                {/* Режим метрики (CPC или CPM) */}
                                {generatorField === "budget" && (
                                    <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg mb-4">
                                        <span className="text-sm font-medium">Тип метрики:</span>
                                        <div className="flex gap-2">
                                            <Button
                                                variant={budgetMetricType === "cpc" ? "default" : "outline"}
                                                size="sm"
                                                onClick={() => {
                                                    setBudgetMetricType("cpc");
                                                    setGeneratedValue(null);
                                                }}
                                                disabled={!generatorRowId || !rows.find((r) => r.id === generatorRowId)?.clicks}
                                            >
                                                CPC
                                            </Button>
                                            <Button
                                                variant={budgetMetricType === "cpm" ? "default" : "outline"}
                                                size="sm"
                                                onClick={() => {
                                                    setBudgetMetricType("cpm");
                                                    setGeneratedValue(null);
                                                }}
                                                disabled={!generatorRowId || !rows.find((r) => r.id === generatorRowId)?.impressions}
                                            >
                                                CPM
                                            </Button>
                                        </div>
                                    </div>
                                )}
                                <div>
                                    <label htmlFor="metricValue" className="text-sm font-medium mb-2 block">
                                        {generatorField === "budget" ? (budgetMetricType === "cpc" ? "Желаемый CPC (₽)" : "Желаемый CPM (₽)") : generatorField === "clicks" ? "Желаемый CPC (₽)" : "Желаемый CPM (₽)"}
                                    </label>
                                    <Input id="metricValue" type="number" value={metricValue} onChange={(e) => setMetricValue(e.target.value)} placeholder="0" min="0.01" step="0.01" />
                                    <p className="text-xs text-muted-foreground mt-2">{generatorField === "budget" ? (budgetMetricType === "cpc" ? "Будет рассчитан бюджет на основе кликов и указанного CPC" : "Будет рассчитан бюджет на основе показов и указанного CPM") : generatorField === "clicks" ? "Будет рассчитано количество кликов на основе бюджета и указанного CPC" : "Будет рассчитано количество показов на основе бюджета и указанного CPM"}</p>
                                </div>
                            </>
                        ) : (
                            <>
                                {/* Режим CTR */}
                                <div>
                                    <label htmlFor="metricValue" className="text-sm font-medium mb-2 block">
                                        Желаемый CTR (%)
                                    </label>
                                    <Input id="metricValue" type="number" value={metricValue} onChange={(e) => setMetricValue(e.target.value)} placeholder="0" min="0.01" max="100" step="0.01" />
                                    <p className="text-xs text-muted-foreground mt-2">{generatorField === "clicks" ? "Будет рассчитано количество кликов на основе показов и указанного CTR" : "Будет рассчитано количество показов на основе кликов и указанного CTR"}</p>
                                </div>
                            </>
                        )}

                        <Button onClick={generateRandomValue} className="w-full" variant="outline">
                            <Wand2 className="w-4 h-4 mr-2" />
                            {generatorMode === "range" ? "Сгенерировать" : "Рассчитать"}
                        </Button>

                        {generatedValue !== null && (
                            <div className="p-4 bg-muted rounded-lg">
                                <p className="text-sm text-muted-foreground mb-1">{generatorMode === "range" ? "Сгенерированное значение:" : "Рассчитанное значение:"}</p>
                                <p className="text-2xl font-bold">
                                    {generatorField === "budget" ? formatCurrency(generatedValue) : formatInteger(generatedValue)}
                                    {generatorField === "budget" && " ₽"}
                                </p>
                            </div>
                        )}
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowGeneratorDialog(false)}>
                            Отмена
                        </Button>
                        <Button onClick={applyGeneratedValue} disabled={generatedValue === null}>
                            Применить
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Модальное окно для генератора полной строки */}
            <Dialog open={showFullRowGenerator} onOpenChange={setShowFullRowGenerator}>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Генератор полной строки</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        {/* Выбор стратегии */}
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Выберите стратегию генерации:</label>
                            <div className="grid grid-cols-1 gap-2">
                                <Button
                                    variant={fullRowStrategy === "budget-cpc" ? "default" : "outline"}
                                    className="justify-start h-auto py-3 px-4"
                                    onClick={() => {
                                        setFullRowStrategy("budget-cpc");
                                        setFullRowPreview(null);
                                    }}
                                >
                                    <div className="text-left">
                                        <div className="font-semibold">Бюджет + CPC → Клики + Показы</div>
                                        <div className="text-xs opacity-80">Генерируем бюджет, CPC и CTR. Рассчитываем клики и показы</div>
                                    </div>
                                </Button>
                                <Button
                                    variant={fullRowStrategy === "budget-cpm" ? "default" : "outline"}
                                    className="justify-start h-auto py-3 px-4"
                                    onClick={() => {
                                        setFullRowStrategy("budget-cpm");
                                        setFullRowPreview(null);
                                    }}
                                >
                                    <div className="text-left">
                                        <div className="font-semibold">Бюджет + CPM → Показы + Клики</div>
                                        <div className="text-xs opacity-80">Генерируем бюджет, CPM и CTR. Рассчитываем показы и клики</div>
                                    </div>
                                </Button>
                                <Button
                                    variant={fullRowStrategy === "impressions-ctr" ? "default" : "outline"}
                                    className="justify-start h-auto py-3 px-4"
                                    onClick={() => {
                                        setFullRowStrategy("impressions-ctr");
                                        setFullRowPreview(null);
                                    }}
                                >
                                    <div className="text-left">
                                        <div className="font-semibold">Показы + CTR → Клики + Бюджет</div>
                                        <div className="text-xs opacity-80">Генерируем показы, CTR и CPC. Рассчитываем клики и бюджет</div>
                                    </div>
                                </Button>
                            </div>
                        </div>

                        {/* Поля ввода в зависимости от стратегии */}
                        <div className="space-y-3 p-4 bg-muted rounded-lg">
                            {fullRowStrategy === "budget-cpc" && (
                                <>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="text-sm font-medium mb-2 block">Бюджет от (₽)</label>
                                            <Input type="number" value={fullRowRanges.budgetFrom} onChange={(e) => setFullRowRanges({ ...fullRowRanges, budgetFrom: e.target.value })} placeholder="1000" min="0" step="0.01" />
                                        </div>
                                        <div>
                                            <label className="text-sm font-medium mb-2 block">Бюджет до (₽)</label>
                                            <Input type="number" value={fullRowRanges.budgetTo} onChange={(e) => setFullRowRanges({ ...fullRowRanges, budgetTo: e.target.value })} placeholder="5000" min="0" step="0.01" />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="text-sm font-medium mb-2 block">CPC от (₽)</label>
                                            <Input type="number" value={fullRowRanges.cpcFrom} onChange={(e) => setFullRowRanges({ ...fullRowRanges, cpcFrom: e.target.value })} placeholder="10" min="0.01" step="0.01" />
                                        </div>
                                        <div>
                                            <label className="text-sm font-medium mb-2 block">CPC до (₽)</label>
                                            <Input type="number" value={fullRowRanges.cpcTo} onChange={(e) => setFullRowRanges({ ...fullRowRanges, cpcTo: e.target.value })} placeholder="50" min="0.01" step="0.01" />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="text-sm font-medium mb-2 block">CTR от (%)</label>
                                            <Input type="number" value={fullRowRanges.ctrFrom} onChange={(e) => setFullRowRanges({ ...fullRowRanges, ctrFrom: e.target.value })} placeholder="1" min="0.01" max="100" step="0.01" />
                                        </div>
                                        <div>
                                            <label className="text-sm font-medium mb-2 block">CTR до (%)</label>
                                            <Input type="number" value={fullRowRanges.ctrTo} onChange={(e) => setFullRowRanges({ ...fullRowRanges, ctrTo: e.target.value })} placeholder="5" min="0.01" max="100" step="0.01" />
                                        </div>
                                    </div>
                                </>
                            )}

                            {fullRowStrategy === "budget-cpm" && (
                                <>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="text-sm font-medium mb-2 block">Бюджет от (₽)</label>
                                            <Input type="number" value={fullRowRanges.budgetFrom} onChange={(e) => setFullRowRanges({ ...fullRowRanges, budgetFrom: e.target.value })} placeholder="1000" min="0" step="0.01" />
                                        </div>
                                        <div>
                                            <label className="text-sm font-medium mb-2 block">Бюджет до (₽)</label>
                                            <Input type="number" value={fullRowRanges.budgetTo} onChange={(e) => setFullRowRanges({ ...fullRowRanges, budgetTo: e.target.value })} placeholder="5000" min="0" step="0.01" />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="text-sm font-medium mb-2 block">CPM от (₽)</label>
                                            <Input type="number" value={fullRowRanges.cpmFrom} onChange={(e) => setFullRowRanges({ ...fullRowRanges, cpmFrom: e.target.value })} placeholder="20" min="0.01" step="0.01" />
                                        </div>
                                        <div>
                                            <label className="text-sm font-medium mb-2 block">CPM до (₽)</label>
                                            <Input type="number" value={fullRowRanges.cpmTo} onChange={(e) => setFullRowRanges({ ...fullRowRanges, cpmTo: e.target.value })} placeholder="100" min="0.01" step="0.01" />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="text-sm font-medium mb-2 block">CTR от (%)</label>
                                            <Input type="number" value={fullRowRanges.ctrFrom} onChange={(e) => setFullRowRanges({ ...fullRowRanges, ctrFrom: e.target.value })} placeholder="1" min="0.01" max="100" step="0.01" />
                                        </div>
                                        <div>
                                            <label className="text-sm font-medium mb-2 block">CTR до (%)</label>
                                            <Input type="number" value={fullRowRanges.ctrTo} onChange={(e) => setFullRowRanges({ ...fullRowRanges, ctrTo: e.target.value })} placeholder="5" min="0.01" max="100" step="0.01" />
                                        </div>
                                    </div>
                                </>
                            )}

                            {fullRowStrategy === "impressions-ctr" && (
                                <>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="text-sm font-medium mb-2 block">Показы от</label>
                                            <Input type="number" value={fullRowRanges.impressionsFrom} onChange={(e) => setFullRowRanges({ ...fullRowRanges, impressionsFrom: e.target.value })} placeholder="10000" min="1" step="1" />
                                        </div>
                                        <div>
                                            <label className="text-sm font-medium mb-2 block">Показы до</label>
                                            <Input type="number" value={fullRowRanges.impressionsTo} onChange={(e) => setFullRowRanges({ ...fullRowRanges, impressionsTo: e.target.value })} placeholder="100000" min="1" step="1" />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="text-sm font-medium mb-2 block">CTR от (%)</label>
                                            <Input type="number" value={fullRowRanges.ctrFrom} onChange={(e) => setFullRowRanges({ ...fullRowRanges, ctrFrom: e.target.value })} placeholder="1" min="0.01" max="100" step="0.01" />
                                        </div>
                                        <div>
                                            <label className="text-sm font-medium mb-2 block">CTR до (%)</label>
                                            <Input type="number" value={fullRowRanges.ctrTo} onChange={(e) => setFullRowRanges({ ...fullRowRanges, ctrTo: e.target.value })} placeholder="5" min="0.01" max="100" step="0.01" />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="text-sm font-medium mb-2 block">CPC от (₽)</label>
                                            <Input type="number" value={fullRowRanges.cpcFrom} onChange={(e) => setFullRowRanges({ ...fullRowRanges, cpcFrom: e.target.value })} placeholder="10" min="0.01" step="0.01" />
                                        </div>
                                        <div>
                                            <label className="text-sm font-medium mb-2 block">CPC до (₽)</label>
                                            <Input type="number" value={fullRowRanges.cpcTo} onChange={(e) => setFullRowRanges({ ...fullRowRanges, cpcTo: e.target.value })} placeholder="50" min="0.01" step="0.01" />
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>

                        <Button onClick={generateFullRow} className="w-full" size="lg">
                            <Wand2 className="w-4 h-4 mr-2" />
                            Сгенерировать
                        </Button>

                        {/* Превью */}
                        {fullRowPreview && (
                            <div className="p-4 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-950 dark:to-blue-950 rounded-lg border-2 border-purple-200 dark:border-purple-800">
                                <p className="text-sm font-semibold mb-3 text-purple-900 dark:text-purple-100">Превью сгенерированных значений:</p>
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="bg-white dark:bg-gray-900 p-3 rounded">
                                        <p className="text-xs text-muted-foreground mb-1">Бюджет</p>
                                        <p className="text-lg font-bold">{formatCurrency(fullRowPreview.budget)} ₽</p>
                                    </div>
                                    <div className="bg-white dark:bg-gray-900 p-3 rounded">
                                        <p className="text-xs text-muted-foreground mb-1">Показы</p>
                                        <p className="text-lg font-bold">{formatInteger(fullRowPreview.impressions)}</p>
                                    </div>
                                    <div className="bg-white dark:bg-gray-900 p-3 rounded">
                                        <p className="text-xs text-muted-foreground mb-1">Клики</p>
                                        <p className="text-lg font-bold">{formatInteger(fullRowPreview.clicks)}</p>
                                    </div>
                                    <div className="bg-white dark:bg-gray-900 p-3 rounded">
                                        <p className="text-xs text-muted-foreground mb-1">CPC</p>
                                        <p className="text-lg font-bold">{formatCurrency(fullRowPreview.cpc)} ₽</p>
                                    </div>
                                    <div className="bg-white dark:bg-gray-900 p-3 rounded">
                                        <p className="text-xs text-muted-foreground mb-1">CPM</p>
                                        <p className="text-lg font-bold">{formatCurrency(fullRowPreview.cpm)} ₽</p>
                                    </div>
                                    <div className="bg-white dark:bg-gray-900 p-3 rounded">
                                        <p className="text-xs text-muted-foreground mb-1">CTR</p>
                                        <p className="text-lg font-bold">{formatCTR(fullRowPreview.ctr, platform)}%</p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowFullRowGenerator(false)}>
                            Отмена
                        </Button>
                        <Button onClick={applyFullRow} disabled={!fullRowPreview}>
                            Применить
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
