import type { Platform, CalculatedMetrics } from "@/types";

/**
 * Округляет число до указанного количества знаков после запятой
 */
function roundTo(value: number, decimals: number = 2): number {
    return Math.round(value * 10 ** decimals) / 10 ** decimals;
}

/**
 * Рассчитывает рекламные метрики в зависимости от платформы
 * @param platform - платформа (VK или Yandex), зарезервировано для будущих различий в расчетах
 */
export function calculateMetrics(budget: number, impressions: number, clicks: number, _platform: Platform): CalculatedMetrics {
    // CTR (Click-Through Rate) - процент кликов от показов
    const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0;

    // eCPC (effective Cost Per Click) - эффективная стоимость клика
    const ecpc = clicks > 0 ? roundTo(budget / clicks, 2) : 0;

    // eCPM (effective Cost Per Mille) - эффективная стоимость 1000 показов
    const ecpm = impressions > 0 ? roundTo((budget / impressions) * 1000, 2) : 0;

    // Для VK используем 2 знака после запятой для CTR, для Yandex - 2
    const ctrDecimals = 2;

    return {
        ctr: roundTo(ctr, ctrDecimals),
        ecpc,
        ecpm,
    };
}

/**
 * Форматирует CTR в зависимости от платформы
 * Всегда использует запятую как десятичный разделитель
 * VK: убирает незначащие нули (1.20 → 1,2, 0.70 → 0,7)
 * Яндекс: всегда 2 знака после запятой (1.20 → 1,20, 0.70 → 0,70)
 */
export function formatCTR(value: number, platform: Platform): string {
    if (platform === "yandex") {
        return value.toFixed(2).replace(".", ",");
    }
    return parseFloat(value.toFixed(2)).toString().replace(".", ",");
}

/**
 * Форматирует число для отображения с указанным количеством знаков после запятой
 * Убирает незначащие нули в конце (1.20 → 1.2, 0.70 → 0.7)
 * @deprecated Используйте formatCTR для CTR с учетом платформы
 */
export function formatNumber(value: number, decimals: number = 2): string {
    return parseFloat(value.toFixed(decimals)).toString();
}

/**
 * Форматирует денежные значения (CPM, CPC) всегда с 2 знаками после запятой
 * Использует запятую как десятичный разделитель
 * Добавляет пробелы для разделения разрядов: 14600.50 → 14 600,50
 */
export function formatCurrency(value: number): string {
    const parts = value.toFixed(2).split(".");
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    return parts.join(",");
}

/**
 * Форматирует целые числа с разделителями разрядов
 * 32827 → 32 827
 */
export function formatInteger(value: number): string {
    return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}
