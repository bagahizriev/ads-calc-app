export type Platform = "vk" | "yandex";

export interface CampaignRow {
    id: string;
    campaignId?: string; // ID кампании для Яндекса
    name: string;
    budget: number;
    impressions: number;
    clicks: number;
}

export interface CalculatedMetrics {
    ctr: number;
    ecpc: number;
    ecpm: number;
}

export interface CampaignData {
    platform: Platform;
    rows: CampaignRow[];
}
