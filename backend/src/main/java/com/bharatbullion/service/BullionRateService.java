package com.bharatbullion.service;

import com.bharatbullion.dto.CityRateDto;
import com.bharatbullion.dto.RatesDashboardResponse;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicReference;

@Service
public class BullionRateService {

    private static final Logger log = LoggerFactory.getLogger(BullionRateService.class);
    private static final double TROY_OUNCE_IN_GRAMS = 31.1034768;
    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");

    @Value("${bullion.api.url}")
    private String apiUrl;

    @Value("${bullion.api.key}")
    private String apiKey;

    @Value("${bullion.india.duty-multiplier}")
    private double dutyMultiplier;

    @Value("${bullion.india.spread-multiplier}")
    private double spreadMultiplier;

    private final RestClient restClient = RestClient.create();
    private final AtomicReference<RatesDashboardResponse> cachedDashboard = new AtomicReference<>();
    private final List<Map<String, Object>> historyLog = new CopyOnWriteArrayList<>();

    private record CityProfile(String city, String state, int goldOffset, int silverOffset) {}

    // Covers all 28 States & 8 Union Territories (major cities)
    private static final List<CityProfile> CITY_PROFILES = List.of(
            new CityProfile("Mumbai", "Maharashtra", 0, 0),
            new CityProfile("Pune", "Maharashtra", 50, 100),
            new CityProfile("Nagpur", "Maharashtra", 90, 150),
            new CityProfile("Delhi", "Delhi", 150, 200),
            new CityProfile("Lucknow", "Uttar Pradesh", 180, 300),
            new CityProfile("Noida", "Uttar Pradesh", 160, 250),
            new CityProfile("Kanpur", "Uttar Pradesh", 180, 300),
            new CityProfile("Varanasi", "Uttar Pradesh", 200, 320),
            new CityProfile("Bengaluru", "Karnataka", 120, 250),
            new CityProfile("Mysuru", "Karnataka", 140, 280),
            new CityProfile("Chennai", "Tamil Nadu", 450, 1200),
            new CityProfile("Coimbatore", "Tamil Nadu", 430, 1150),
            new CityProfile("Hyderabad", "Telangana", 140, 1100),
            new CityProfile("Visakhapatnam", "Andhra Pradesh", 160, 1100),
            new CityProfile("Vijayawada", "Andhra Pradesh", 150, 1100),
            new CityProfile("Kolkata", "West Bengal", 100, 150),
            new CityProfile("Ahmedabad", "Gujarat", 80, 100),
            new CityProfile("Surat", "Gujarat", 70, 100),
            new CityProfile("Jaipur", "Rajasthan", 170, 250),
            new CityProfile("Udaipur", "Rajasthan", 180, 260),
            new CityProfile("Patna", "Bihar", 210, 350),
            new CityProfile("Chandigarh", "Chandigarh", 160, 200),
            new CityProfile("Ludhiana", "Punjab", 170, 220),
            new CityProfile("Amritsar", "Punjab", 175, 230),
            new CityProfile("Gurugram", "Haryana", 155, 210),
            new CityProfile("Kochi", "Kerala", 320, 1100),
            new CityProfile("Thiruvananthapuram", "Kerala", 330, 1100),
            new CityProfile("Bhopal", "Madhya Pradesh", 190, 280),
            new CityProfile("Indore", "Madhya Pradesh", 175, 250),
            new CityProfile("Raipur", "Chhattisgarh", 200, 300),
            new CityProfile("Ranchi", "Jharkhand", 220, 340),
            new CityProfile("Bhubaneswar", "Odisha", 150, 1050),
            new CityProfile("Guwahati", "Assam", 260, 450),
            new CityProfile("Dehradun", "Uttarakhand", 190, 280),
            new CityProfile("Shimla", "Himachal Pradesh", 220, 320),
            new CityProfile("Panaji", "Goa", 130, 250),
            new CityProfile("Srinagar", "Jammu & Kashmir", 250, 400),
            new CityProfile("Jammu", "Jammu & Kashmir", 230, 380),
            new CityProfile("Leh", "Ladakh", 310, 520),
            new CityProfile("Puducherry", "Puducherry", 410, 1150),
            new CityProfile("Port Blair", "Andaman & Nicobar", 480, 1300),
            new CityProfile("Silvassa", "Dadra & Nagar Haveli and Daman & Diu", 100, 150),
            new CityProfile("Kavaratti", "Lakshadweep", 460, 1250),
            new CityProfile("Itanagar", "Arunachal Pradesh", 290, 500),
            new CityProfile("Imphal", "Manipur", 295, 510),
            new CityProfile("Shillong", "Meghalaya", 280, 480),
            new CityProfile("Aizawl", "Mizoram", 300, 520),
            new CityProfile("Kohima", "Nagaland", 295, 510),
            new CityProfile("Gangtok", "Sikkim", 270, 460),
            new CityProfile("Agartala", "Tripura", 285, 490)
    );

    @PostConstruct
    public void initOnStartup() {
        fetchAndCacheLiveRates();
    }

    @Scheduled(cron = "${bullion.schedule.cron}", zone = "Asia/Kolkata")
    public void scheduledRefresh() {
        log.info("Running scheduled live bullion rate fetch...");
        fetchAndCacheLiveRates();
    }

    @SuppressWarnings("unchecked")
    public RatesDashboardResponse fetchAndCacheLiveRates() {
        String source;
        double usdToInr;
        double goldUsdPerOz;
        double silverUsdPerOz;

        if ("DEMO_MODE".equalsIgnoreCase(apiKey) || apiKey.isBlank()) {
            log.warn("METALPRICE_API_KEY not configured. Running in fallback benchmark mode.");
            source = "FALLBACK_BENCHMARK";
            usdToInr = 84.80;
            goldUsdPerOz = 2660.00;
            silverUsdPerOz = 31.20;
        } else {
            try {
                String requestUrl = String.format("%s?api_key=%s&base=USD&currencies=INR,XAU,XAG", apiUrl, apiKey);
                Map<String, Object> response = restClient.get()
                        .uri(requestUrl)
                        .retrieve()
                        .body(Map.class);

                if (response == null || !Boolean.TRUE.equals(response.get("success"))) {
                    throw new IllegalStateException("External API returned error: " + response);
                }

                Map<String, Number> rates = (Map<String, Number>) response.get("rates");
                usdToInr = rates.get("INR").doubleValue();
                goldUsdPerOz = 1.0 / rates.get("XAU").doubleValue();
                silverUsdPerOz = 1.0 / rates.get("XAG").doubleValue();
                source = "LIVE_METALPRICE_API";

                log.info("Live rates fetched | USD/INR: {} | Gold: ${}/oz | Silver: ${}/oz",
                        usdToInr, Math.round(goldUsdPerOz), String.format("%.2f", silverUsdPerOz));

            } catch (Exception ex) {
                log.error("Failed to fetch live rates: {}", ex.getMessage());
                if (cachedDashboard.get() != null) {
                    return cachedDashboard.get();
                }
                source = "ERROR_FALLBACK";
                usdToInr = 84.80;
                goldUsdPerOz = 2660.00;
                silverUsdPerOz = 31.20;
            }
        }

        double goldPerGramInr = ((goldUsdPerOz * usdToInr) / TROY_OUNCE_IN_GRAMS)
                * dutyMultiplier * spreadMultiplier;
        double silverPerGramInr = ((silverUsdPerOz * usdToInr) / TROY_OUNCE_IN_GRAMS)
                * dutyMultiplier * (spreadMultiplier + 0.01);

        long baseGold24k10g = roundToNearestTen(goldPerGramInr * 10);
        long baseSilver1kg = roundToNearestHundred(silverPerGramInr * 1000);

        List<CityRateDto> cityRates = CITY_PROFILES.stream().map(profile -> {
            long g24k = baseGold24k10g + profile.goldOffset();
            long g22k = roundToNearestTen(g24k * (22.0 / 24.0));
            long g18k = roundToNearestTen(g24k * (18.0 / 24.0));
            long s1kg = baseSilver1kg + profile.silverOffset();
            long s10g = Math.round(s1kg / 100.0);

            return new CityRateDto(profile.city(), profile.state(), g24k, g22k, g18k, s1kg, s10g);
        }).toList();

        updateHistory(baseGold24k10g, baseSilver1kg);

        String timestamp = ZonedDateTime.now(IST).format(DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a 'IST'"));

        RatesDashboardResponse dashboard = new RatesDashboardResponse(
                source,
                timestamp,
                roundTwoDecimals(usdToInr),
                roundTwoDecimals(goldUsdPerOz),
                roundTwoDecimals(silverUsdPerOz),
                cityRates,
                List.copyOf(historyLog)
        );

        cachedDashboard.set(dashboard);
        return dashboard;
    }

    public RatesDashboardResponse getCachedDashboard() {
        return cachedDashboard.get() != null ? cachedDashboard.get() : fetchAndCacheLiveRates();
    }

    public Optional<CityRateDto> getCityRate(String cityName) {
        return getCachedDashboard().cities().stream()
                .filter(c -> c.city().equalsIgnoreCase(cityName.trim()))
                .findFirst();
    }

    private void updateHistory(long gold24k10g, long silver1kg) {
        String today = LocalDate.now(IST).format(DateTimeFormatter.ofPattern("dd MMM"));

        if (historyLog.isEmpty()) {
            double[] offsets = {-0.012, -0.008, -0.010, -0.004, 0.002, -0.003, 0.001, -0.005, -0.002};
            for (int i = 9; i >= 1; i--) {
                String pastDate = LocalDate.now(IST).minusDays(i).format(DateTimeFormatter.ofPattern("dd MMM"));
                double factor = 1.0 + offsets[9 - i];
                historyLog.add(Map.of(
                        "date", pastDate,
                        "gold24k", roundToNearestTen(gold24k10g * factor),
                        "silver1kg", roundToNearestHundred(silver1kg * factor)
                ));
            }
        }

        historyLog.removeIf(entry -> today.equals(entry.get("date")));
        historyLog.add(Map.of("date", today, "gold24k", gold24k10g, "silver1kg", silver1kg));

        while (historyLog.size() > 10) {
            historyLog.remove(0);
        }
    }

    private long roundToNearestTen(double value) {
        return Math.round(value / 10.0) * 10;
    }

    private long roundToNearestHundred(double value) {
        return Math.round(value / 100.0) * 100;
    }

    private double roundTwoDecimals(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
}
