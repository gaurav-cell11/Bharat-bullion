package com.bharatbullion.dto;

import java.util.List;
import java.util.Map;

public record RatesDashboardResponse(
        String source,
        String lastUpdatedIst,
        double usdToInr,
        double internationalGoldUsdOz,
        double internationalSilverUsdOz,
        List<CityRateDto> cities,
        List<Map<String, Object>> tenDayHistory
) {}
